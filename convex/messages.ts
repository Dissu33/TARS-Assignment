import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Send a message
export const sendMessage = mutation({
    args: {
        conversationId: v.id("conversations"),
        senderId: v.id("users"),
        content: v.string(),
    },
    handler: async (ctx, args) => {
        const messageId = await ctx.db.insert("messages", {
            conversationId: args.conversationId,
            senderId: args.senderId,
            content: args.content,
            isDeleted: false,
            reactions: [],
        });

        // Update conversation with last message info
        await ctx.db.patch(args.conversationId, {
            lastMessageId: messageId,
            lastMessageTime: Date.now(),
        });

        // Clear typing indicator
        const typingIndicator = await ctx.db
            .query("typingIndicators")
            .withIndex("by_conversation_user", (q) =>
                q
                    .eq("conversationId", args.conversationId)
                    .eq("userId", args.senderId)
            )
            .unique();

        if (typingIndicator) {
            await ctx.db.delete(typingIndicator._id);
        }

        return messageId;
    },
});

// Get messages for a conversation
export const getMessages = query({
    args: {
        conversationId: v.id("conversations"),
    },
    handler: async (ctx, args) => {
        const messages = await ctx.db
            .query("messages")
            .withIndex("by_conversation", (q) =>
                q.eq("conversationId", args.conversationId)
            )
            .order("asc")
            .collect();

        // Fetch sender details for each message
        const messagesWithSenders = await Promise.all(
            messages.map(async (message) => {
                const sender = await ctx.db.get(message.senderId);
                return { ...message, sender };
            })
        );

        return messagesWithSenders;
    },
});

// Soft delete a message
export const deleteMessage = mutation({
    args: {
        messageId: v.id("messages"),
        userId: v.id("users"),
    },
    handler: async (ctx, args) => {
        const message = await ctx.db.get(args.messageId);
        if (!message) throw new Error("Message not found");
        if (message.senderId !== args.userId)
            throw new Error("Not authorized to delete this message");

        await ctx.db.patch(args.messageId, { isDeleted: true });
    },
});

// Toggle reaction on a message
export const toggleReaction = mutation({
    args: {
        messageId: v.id("messages"),
        userId: v.id("users"),
        emoji: v.string(),
    },
    handler: async (ctx, args) => {
        const message = await ctx.db.get(args.messageId);
        if (!message) throw new Error("Message not found");

        const reactions = message.reactions ?? [];
        const existingReaction = reactions.find((r) => r.emoji === args.emoji);

        if (existingReaction) {
            const hasReacted = existingReaction.userIds.includes(args.userId);
            if (hasReacted) {
                // Remove reaction
                const updatedUserIds = existingReaction.userIds.filter(
                    (id) => id !== args.userId
                );
                const updatedReactions =
                    updatedUserIds.length === 0
                        ? reactions.filter((r) => r.emoji !== args.emoji)
                        : reactions.map((r) =>
                            r.emoji === args.emoji ? { ...r, userIds: updatedUserIds } : r
                        );
                await ctx.db.patch(args.messageId, { reactions: updatedReactions });
            } else {
                // Add reaction
                const updatedReactions = reactions.map((r) =>
                    r.emoji === args.emoji
                        ? { ...r, userIds: [...r.userIds, args.userId] }
                        : r
                );
                await ctx.db.patch(args.messageId, { reactions: updatedReactions });
            }
        } else {
            // New reaction
            await ctx.db.patch(args.messageId, {
                reactions: [...reactions, { emoji: args.emoji, userIds: [args.userId] }],
            });
        }
    },
});

// Set typing indicator
export const setTyping = mutation({
    args: {
        conversationId: v.id("conversations"),
        userId: v.id("users"),
        isTyping: v.boolean(),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("typingIndicators")
            .withIndex("by_conversation_user", (q) =>
                q
                    .eq("conversationId", args.conversationId)
                    .eq("userId", args.userId)
            )
            .unique();

        if (args.isTyping) {
            if (existing) {
                await ctx.db.patch(existing._id, { lastTypedAt: Date.now() });
            } else {
                await ctx.db.insert("typingIndicators", {
                    conversationId: args.conversationId,
                    userId: args.userId,
                    lastTypedAt: Date.now(),
                });
            }
        } else {
            if (existing) {
                await ctx.db.delete(existing._id);
            }
        }
    },
});

// Get typing indicators for a conversation
export const getTypingUsers = query({
    args: {
        conversationId: v.id("conversations"),
        currentUserId: v.id("users"),
    },
    handler: async (ctx, args) => {
        const twoSecondsAgo = Date.now() - 2000;

        const typingIndicators = await ctx.db
            .query("typingIndicators")
            .withIndex("by_conversation", (q) =>
                q.eq("conversationId", args.conversationId)
            )
            .collect();

        const activeTypers = typingIndicators.filter(
            (t) =>
                t.userId !== args.currentUserId && t.lastTypedAt > twoSecondsAgo
        );

        const typingUsers = await Promise.all(
            activeTypers.map((t) => ctx.db.get(t.userId))
        );

        return typingUsers.filter(Boolean);
    },
});
