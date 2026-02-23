import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Upsert user from Clerk webhook or on login
export const upsertUser = mutation({
    args: {
        clerkId: v.string(),
        name: v.string(),
        email: v.string(),
        imageUrl: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
            .unique();

        if (existing) {
            await ctx.db.patch(existing._id, { 
                name: args.name,
                email: args.email,
                imageUrl: args.imageUrl,
                isOnline: true,
                lastSeen: Date.now(),
            });
            return existing._id;
        } else {
            return await ctx.db.insert("users", {
                clerkId: args.clerkId,
                name: args.name,
                email: args.email,
                imageUrl: args.imageUrl,
                isOnline: true,
                lastSeen: Date.now(),
            });
        }
    },
});

// Set user online status
export const setOnlineStatus = mutation({
    args: {
        clerkId: v.string(),
        isOnline: v.boolean(),
    },
    handler: async (ctx, args) => {
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
            .unique();

        if (user) {
            await ctx.db.patch(user._id, {
                isOnline: args.isOnline,
                lastSeen: Date.now(),
            });
        }
    },
});

// Get all users except the current user
export const getAllUsers = query({
    args: {
        currentClerkId: v.string(),
        searchQuery: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        let users = await ctx.db.query("users").collect();

        // Exclude current user
        users = users.filter((u) => u.clerkId !== args.currentClerkId);

        // Filter by search query
        if (args.searchQuery && args.searchQuery.trim() !== "") {
            const query = args.searchQuery.toLowerCase().trim();
            users = users.filter((u) => u.name.toLowerCase().includes(query));
        }

        return users;
    },
});

// Get user by clerk ID
export const getUserByClerkId = query({
    args: { clerkId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
            .unique();
    },
});

// Get user by internal ID
export const getUserById = query({
    args: { userId: v.id("users") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.userId);
    },
});
