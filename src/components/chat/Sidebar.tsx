"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, MessageSquarePlus, LogOut, Users, RefreshCw } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { formatConversationTime } from "@/lib/formatTime";
import { cn } from "@/lib/utils";
import { NewConversationModal } from "@/components/chat/NewConversationModal";
import { Skeleton } from "@/components/ui/skeleton";

interface SidebarProps {
    selectedConversationId: Id<"conversations"> | null;
    onSelectConversation: (id: Id<"conversations">) => void;
}

export function Sidebar({ selectedConversationId, onSelectConversation }: SidebarProps) {
    const { user } = useUser();
    const { signOut } = useClerk();
    const [showNewConversation, setShowNewConversation] = useState(false);

    const currentUser = useQuery(
        api.users.getUserByClerkId,
        user ? { clerkId: user.id } : "skip"
    );

    const conversations = useQuery(
        api.conversations.getUserConversations,
        currentUser ? { userId: currentUser._id } : "skip"
    );

    const getOtherParticipant = (conv: { members?: any[], isGroup?: boolean }) => {
        if (conv.isGroup) return null;
        return conv.members?.find((m: any) => m?.clerkId !== user?.id);
    };

    const getConversationLabel = (conv: { isGroup?: boolean, groupName?: string, members?: any[] }) => {
        if (conv.isGroup) return conv.groupName ?? "Group Chat";
        const other = getOtherParticipant(conv);
        return other?.name ?? "Unknown";
    };

    const getConversationAvatar = (conv: { isGroup?: boolean, members?: any[] }) => {
        if (conv.isGroup) return null;
        return getOtherParticipant(conv)?.imageUrl;
    };

    const getConversationInitials = (conv: { isGroup?: boolean, groupName?: string, members?: any[] }) => {
        const label = getConversationLabel(conv);
        return label.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
    };

    const isOnline = (conv: { isGroup?: boolean, members?: any[] }) => {
        if (conv.isGroup) return false;
        return getOtherParticipant(conv)?.isOnline ?? false;
    };

    return (
        <>
            <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
                {/* Header */}
                <div className="p-4 border-b border-sidebar-border flex items-center gap-3">
                    <div className="relative">
                        <Avatar className="h-9 w-9">
                            <AvatarImage src={user?.imageUrl} alt={user?.fullName ?? ""} />
                            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                                {user?.fullName?.split(" ").map((w) => w[0]).slice(0, 2).join("") ?? "?"}
                            </AvatarFallback>
                        </Avatar>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-sidebar online-indicator" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-sidebar-foreground truncate">
                            {user?.fullName ?? "You"}
                        </p>
                        <p className="text-xs text-muted-foreground">Online</p>
                    </div>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => setShowNewConversation(true)}
                            title="New conversation"
                        >
                            <MessageSquarePlus className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => signOut()}
                            title="Sign out"
                        >
                            <LogOut className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Title */}
                <div className="px-4 pt-4 pb-2">
                    <h1 className="text-lg font-bold text-foreground">Messages</h1>
                </div>

                {/* Conversation list */}
                <ScrollArea className="flex-1 px-2">
                    {!conversations ? (
                        // Skeleton loading state
                        <div className="space-y-1 p-1">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 rounded-xl">
                                    <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Skeleton className="h-4 w-3/4 rounded" />
                                            <Skeleton className="h-3 w-1/4 rounded" />
                                        </div>
                                        <Skeleton className="h-3 w-full rounded" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : conversations.length === 0 ? (
                        // Empty state
                        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                                <MessageSquarePlus className="w-7 h-7 text-muted-foreground" />
                            </div>
                            <p className="text-sm font-medium text-foreground mb-1">No conversations yet</p>
                            <p className="text-xs text-muted-foreground">
                                Start a chat by clicking the{" "}
                                <button
                                    onClick={() => setShowNewConversation(true)}
                                    className="text-primary underline underline-offset-2"
                                >
                                    new message
                                </button>{" "}
                                icon above.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-0.5 p-1">
                            {conversations.map((conv) => {
                                const isSelected = conv._id === selectedConversationId;
                                const label = getConversationLabel(conv);
                                const avatar = getConversationAvatar(conv);
                                const initials = getConversationInitials(conv);
                                const online = isOnline(conv);
                                const lastMsgContent = conv.lastMessage?.isDeleted
                                    ? "This message was deleted"
                                    : conv.lastMessage?.content;

                                return (
                                    <button
                                        key={conv._id}
                                        onClick={() => onSelectConversation(conv._id)}
                                        className={cn(
                                            "w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all duration-150",
                                            isSelected
                                                ? "bg-accent text-accent-foreground"
                                                : "hover:bg-accent/50 text-sidebar-foreground"
                                        )}
                                    >
                                        <div className="relative flex-shrink-0">
                                            <Avatar className="h-10 w-10">
                                                {avatar && <AvatarImage src={avatar} alt={label} />}
                                                <AvatarFallback
                                                    className={cn(
                                                        "text-sm font-medium",
                                                        conv.isGroup
                                                            ? "bg-purple-600 text-white"
                                                            : "bg-primary text-primary-foreground"
                                                    )}
                                                >
                                                    {conv.isGroup ? (
                                                        <Users className="w-4 h-4" />
                                                    ) : (
                                                        initials
                                                    )}
                                                </AvatarFallback>
                                            </Avatar>
                                            {online && !conv.isGroup && (
                                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-sidebar" />
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-1">
                                                <p className="text-sm font-semibold truncate">{label}</p>
                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    {conv.lastMessageTime && (
                                                        <span className="text-[10px] text-muted-foreground">
                                                            {formatConversationTime(conv.lastMessageTime)}
                                                        </span>
                                                    )}
                                                    {conv.unreadCount > 0 && (
                                                        <Badge className="h-4 min-w-4 px-1 text-[10px] bg-primary text-primary-foreground">
                                                            {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                            <p
                                                className={cn(
                                                    "text-xs truncate mt-0.5",
                                                    conv.unreadCount > 0
                                                        ? "text-foreground font-medium"
                                                        : "text-muted-foreground",
                                                    conv.lastMessage?.isDeleted && "italic"
                                                )}
                                            >
                                                {lastMsgContent ?? "No messages yet"}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </ScrollArea>
            </div>

            {currentUser && (
                <NewConversationModal
                    open={showNewConversation}
                    onClose={() => setShowNewConversation(false)}
                    currentUser={currentUser}
                    onSelectConversation={onSelectConversation}
                />
            )}
        </>
    );
}
