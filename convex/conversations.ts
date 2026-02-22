import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Get or create a direct conversation between two users
export const getOrCreateConversation = mutation({
    args: {
        currentUserId: v.id("users"),
        otherUserId: v.id("users"),
    },
    handler: async (ctx, args) => {
        // Find existing direct conversation
        const currentUserMemberships = await ctx.db
            .query("conversationMembers")
            .withIndex("by_user", (q) => q.eq("userId", args.currentUserId))
            .collect();

        for (const membership of currentUserMemberships) {
            const conversation = await ctx.db.get(membership.conversationId);
            if (!conversation || conversation.isGroup) continue;

            const members = await ctx.db
                .query("conversationMembers")
                .withIndex("by_conversation", (q) =>
                    q.eq("conversationId", conversation._id)
                )
                .collect();

            const memberIds = members.map((m) => m.userId);
            if (
                memberIds.length === 2 &&
                memberIds.includes(args.otherUserId as Id<"users">)
            ) {
                return conversation._id;
            }
        }

        // Create new conversation
        const conversationId = await ctx.db.insert("conversations", {
            participantIds: [args.currentUserId, args.otherUserId],
            lastMessageTime: Date.now(),
            isGroup: false,
        });

        // Add both members
        await ctx.db.insert("conversationMembers", {
            conversationId,
            userId: args.currentUserId,
            lastReadTime: Date.now(),
        });

        await ctx.db.insert("conversationMembers", {
            conversationId,
            userId: args.otherUserId,
            lastReadTime: 0,
        });

        return conversationId;
    },
});

// Create a group conversation
export const createGroupConversation = mutation({
    args: {
        creatorId: v.id("users"),
        memberIds: v.array(v.id("users")),
        groupName: v.string(),
    },
    handler: async (ctx, args) => {
        const allMembers = [args.creatorId, ...args.memberIds];

        const conversationId = await ctx.db.insert("conversations", {
            participantIds: allMembers,
            lastMessageTime: Date.now(),
            isGroup: true,
            groupName: args.groupName,
            groupCreatorId: args.creatorId,
        });

        for (const memberId of allMembers) {
            await ctx.db.insert("conversationMembers", {
                conversationId,
                userId: memberId,
                lastReadTime: memberId === args.creatorId ? Date.now() : 0,
            });
        }

        return conversationId;
    },
});

// Get all conversations for a user with details
export const getUserConversations = query({
    args: { userId: v.id("users") },
    handler: async (ctx, args) => {
        const memberships = await ctx.db
            .query("conversationMembers")
            .withIndex("by_user", (q) => q.eq("userId", args.userId))
            .collect();

        const conversations = [];

        for (const membership of memberships) {
            const conversation = await ctx.db.get(membership.conversationId);
            if (!conversation) continue;

            // Get members
            const members = await ctx.db
                .query("conversationMembers")
                .withIndex("by_conversation", (q) =>
                    q.eq("conversationId", conversation._id)
                )
                .collect();

            const memberUsers = await Promise.all(
                members.map((m) => ctx.db.get(m.userId))
            );

            // Get last message
            const lastMessage = conversation.lastMessageId
                ? await ctx.db.get(conversation.lastMessageId)
                : null;

            // Count unread messages
            const lastReadTime = membership.lastReadTime ?? 0;
            const allMessages = await ctx.db
                .query("messages")
                .withIndex("by_conversation", (q) =>
                    q.eq("conversationId", conversation._id)
                )
                .collect();

            const unreadCount = allMessages.filter(
                (m) =>
                    m._creationTime > lastReadTime && m.senderId !== args.userId
            ).length;

            conversations.push({
                ...conversation,
                members: memberUsers.filter(Boolean),
                lastMessage,
                unreadCount,
                lastReadTime,
            });
        }

        // Sort by most recent message
        conversations.sort(
            (a, b) => (b.lastMessageTime ?? 0) - (a.lastMessageTime ?? 0)
        );

        return conversations;
    },
});

// Mark conversation as read
export const markAsRead = mutation({
    args: {
        conversationId: v.id("conversations"),
        userId: v.id("users"),
    },
    handler: async (ctx, args) => {
        const membership = await ctx.db
            .query("conversationMembers")
            .withIndex("by_conversation_user", (q) =>
                q
                    .eq("conversationId", args.conversationId)
                    .eq("userId", args.userId)
            )
            .unique();

        if (membership) {
            await ctx.db.patch(membership._id, {
                lastReadTime: Date.now(),
            });
        }
    },
});
