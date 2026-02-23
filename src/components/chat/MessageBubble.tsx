"use client";

import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMessageTime } from "@/lib/formatTime";
import { toast } from "sonner";

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "👺"];

export interface MessageBubbleProps {
    message: any;
    isOwn: boolean;
    showAvatar: boolean;
    currentUserId: Id<"users">;
    isGroup: boolean;
}

export function MessageBubble({
    message,
    isOwn,
    showAvatar,
    currentUserId,
    isGroup,
}: MessageBubbleProps) {
    const [showReactions, setShowReactions] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const deleteMessage = useMutation(api.messages.deleteMessage);
    const toggleReaction = useMutation(api.messages.toggleReaction);

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            await deleteMessage({ messageId: message._id, userId: currentUserId });
            setShowDeleteConfirm(false);
        } catch (e) {
            console.error(e);
            toast.error("Failed to delete message.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleReaction = async (emoji: string) => {
        await toggleReaction({ messageId: message._id, userId: currentUserId, emoji });
        setShowReactions(false);
    };

    const reactions = message.reactions ?? [];
    const senderName = message.sender?.name ?? "Unknown";
    const senderAvatar = message.sender?.imageUrl;
    const senderInitials = senderName.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();

    return (
        <div
            className={cn(
                "message-bubble flex items-end gap-2 mb-1",
                isOwn ? "flex-row-reverse" : "flex-row",
                !showAvatar && (isOwn ? "pr-9" : "pl-9")
            )}
            onMouseLeave={() => { setShowReactions(false); setShowDeleteConfirm(false); }}
        >
            {/* Avatar */}
            {!isOwn && showAvatar && (
                <Avatar className="h-7 w-7 flex-shrink-0 mb-1">
                    {senderAvatar && <AvatarImage src={senderAvatar} />}
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                        {senderInitials}
                    </AvatarFallback>
                </Avatar>
            )}
            {!isOwn && !showAvatar && <div className="w-7 flex-shrink-0" />}

            {/* Bubble + meta */}
            <div className={cn("group flex flex-col max-w-[70%]", isOwn ? "items-end" : "items-start")}>
                {/* Sender name for groups */}
                {isGroup && !isOwn && showAvatar && (
                    <p className="text-xs text-muted-foreground mb-1 ml-1">{senderName}</p>
                )}

                <div className="relative flex items-end gap-1">
                    {/* Action buttons (own message: left side; others: right side) */}
                    <div
                        className={cn(
                            "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mb-1",
                            isOwn ? "order-first" : "order-last"
                        )}
                    >
                        {/* Reactions button */}
                        <div className="relative">
                            <button
                                onClick={() => setShowReactions(!showReactions)}
                                className="text-muted-foreground hover:text-foreground text-xs p-1 rounded transition-colors"
                                title="React"
                            >
                                😊
                            </button>
                            {showReactions && (
                                <div
                                    className={cn(
                                        "absolute bottom-full mb-1 flex items-center gap-0.5 bg-card border border-border rounded-full p-1 shadow-xl z-10",
                                        isOwn ? "right-0" : "left-0"
                                    )}
                                >
                                    {REACTION_EMOJIS.map((emoji) => (
                                        <button
                                            key={emoji}
                                            onClick={() => handleReaction(emoji)}
                                            className="text-base hover:scale-125 transition-transform p-0.5"
                                        >
                                            {emoji}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Delete button (own messages only) */}
                        {isOwn && !message.isDeleted && (
                            <button
                                onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                                className="text-muted-foreground hover:text-destructive text-xs p-1 rounded transition-colors"
                                title="Delete"
                            >
                                <Trash2 className="h-3 w-3" />
                            </button>
                        )}
                    </div>

                    {/* Message content */}
                    <div
                        className={cn(
                            "relative px-3 py-2 rounded-2xl text-sm",
                            isOwn
                                ? "bg-primary text-primary-foreground rounded-br-sm"
                                : "bg-card text-card-foreground border border-border rounded-bl-sm",
                            message.isDeleted && "opacity-60"
                        )}
                    >
                        {message.isDeleted ? (
                            <span className="italic text-sm">This message was deleted</span>
                        ) : (
                            <p className="break-words whitespace-pre-wrap">{message.content}</p>
                        )}
                    </div>
                </div>

                {/* Delete confirm */}
                {showDeleteConfirm && (
                    <div className="flex items-center gap-1.5 mt-1 mr-1">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">Delete?</span>
                        {isDeleting ? (
                            <Loader2 className="h-3 w-3 animate-spin text-destructive" />
                        ) : (
                            <>
                                <button
                                    onClick={handleDelete}
                                    className="text-xs text-destructive hover:underline font-medium"
                                >
                                    Yes
                                </button>
                                <button
                                    onClick={() => setShowDeleteConfirm(false)}
                                    className="text-xs text-muted-foreground hover:underline"
                                >
                                    No
                                </button>
                            </>
                        )}
                    </div>
                )}

                {/* Reactions display */}
                {reactions.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                        {reactions.map((reaction: any) => {
                            const hasReacted = reaction.userIds.includes(currentUserId);
                            return (
                                <button
                                    key={reaction.emoji}
                                    onClick={() => handleReaction(reaction.emoji)}
                                    className={cn(
                                        "flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded-full border transition-colors",
                                        hasReacted
                                            ? "bg-primary/20 border-primary/40 text-primary"
                                            : "bg-muted border-border text-muted-foreground hover:bg-accent"
                                    )}
                                >
                                    <span>{reaction.emoji}</span>
                                    <span>{reaction.userIds.length}</span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Timestamp */}
                <span className="text-[10px] text-muted-foreground mt-0.5 px-1">
                    {formatMessageTime(message._creationTime)}
                </span>
            </div>
        </div>
    );
}
