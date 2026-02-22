import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    users: defineTable({
        clerkId: v.string(),
        name: v.string(),
        email: v.string(),
        imageUrl: v.optional(v.string()),
        isOnline: v.boolean(),
        lastSeen: v.number(),
    })
        .index("by_clerk_id", ["clerkId"])
        .index("by_email", ["email"]),

    conversations: defineTable({
        participantIds: v.array(v.id("users")),
        lastMessageId: v.optional(v.id("messages")),
        lastMessageTime: v.optional(v.number()),
        isGroup: v.optional(v.boolean()),
        groupName: v.optional(v.string()),
        groupCreatorId: v.optional(v.id("users")),
    }).index("by_last_message_time", ["lastMessageTime"]),

    messages: defineTable({
        conversationId: v.id("conversations"),
        senderId: v.id("users"),
        content: v.string(),
        isDeleted: v.optional(v.boolean()),
        reactions: v.optional(
            v.array(
                v.object({
                    emoji: v.string(),
                    userIds: v.array(v.id("users")),
                })
            )
        ),
    })
        .index("by_conversation", ["conversationId"]),

    conversationMembers: defineTable({
        conversationId: v.id("conversations"),
        userId: v.id("users"),
        lastReadTime: v.optional(v.number()),
    })
        .index("by_conversation", ["conversationId"])
        .index("by_user", ["userId"])
        .index("by_conversation_user", ["conversationId", "userId"]),

    typingIndicators: defineTable({
        conversationId: v.id("conversations"),
        userId: v.id("users"),
        lastTypedAt: v.number(),
    })
        .index("by_conversation", ["conversationId"])
        .index("by_conversation_user", ["conversationId", "userId"]),
});
