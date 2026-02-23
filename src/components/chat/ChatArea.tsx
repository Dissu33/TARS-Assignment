"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState, useRef, useEffect, useCallback } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Send, ChevronDown, Users, AlertCircle, RefreshCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { TypingIndicatorBar } from "@/components/chat/TypingIndicatorBar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface ChatAreaProps {
    conversationId: Id<"conversations">;
    currentUser: {
        _id: Id<"users">;
        clerkId: string;
        name: string;
        imageUrl?: string;
    };
    onBack?: () => void;
}

const EMOJIS = ["👍", "❤️", "😂", "😮",];

export function ChatArea({ conversationId, currentUser, onBack }: ChatAreaProps) {
    const { user } = useUser();
    const [messageText, setMessageText] = useState("");
    const [showScrollButton, setShowScrollButton] = useState(false);
    const [hasNewMessages, setHasNewMessages] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [sendError, setSendError] = useState<{ text: string } | null>(null);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const isAtBottomRef = useRef(true);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevMessageCountRef = useRef(0);

    const conversation = useQuery(api.conversations.getUserConversations, {
        userId: currentUser._id,
    });

    const currentConv = conversation?.find((c) => c._id === conversationId);

    const messages = useQuery(api.messages.getMessages, { conversationId });
    const typingUsers = useQuery(api.messages.getTypingUsers, {
        conversationId,
        currentUserId: currentUser._id,
    });

    const sendMessage = useMutation(api.messages.sendMessage);
    const setTyping = useMutation(api.messages.setTyping);
    const markAsRead = useMutation(api.conversations.markAsRead);

    // Mark conversation as read when it opens
    useEffect(() => {
        markAsRead({ conversationId, userId: currentUser._id });
    }, [conversationId, currentUser._id, markAsRead]);

    // Auto scroll to bottom for new messages
    useEffect(() => {
        if (!messages) return;

        if (messages.length > prevMessageCountRef.current) {
            if (isAtBottomRef.current) {
                bottomRef.current?.scrollIntoView({ behavior: "smooth" });
                setHasNewMessages(false);
            } else {
                setHasNewMessages(true);
            }
        }
        prevMessageCountRef.current = messages.length;
    }, [messages]);

    // Initial scroll to bottom
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "instant" });
    }, [conversationId]);

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const atBottom = distanceFromBottom < 80;
        isAtBottomRef.current = atBottom;
        setShowScrollButton(!atBottom);
        if (atBottom) {
            setHasNewMessages(false);
            markAsRead({ conversationId, userId: currentUser._id });
        }
    }, [conversationId, currentUser._id, markAsRead]);

    const scrollToBottom = () => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        setShowScrollButton(false);
        setHasNewMessages(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setMessageText(e.target.value);

        // Emit typing
        setTyping({ conversationId, userId: currentUser._id, isTyping: true });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            setTyping({ conversationId, userId: currentUser._id, isTyping: false });
        }, 2000);
    };

    const handleSend = async (retryText?: string) => {
        const text = retryText ?? messageText.trim();
        if (!text) return;

        if (!retryText) setMessageText("");
        setSendError(null);
        setIsSending(true);

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        setTyping({ conversationId, userId: currentUser._id, isTyping: false });

        try {
            await sendMessage({
                conversationId,
                senderId: currentUser._id,
                content: text,
            });
            // Mark as read on send
            markAsRead({ conversationId, userId: currentUser._id });
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
        } catch (err) {
            console.error("Failed to send message:", err);
            setSendError({ text });
            toast.error("Failed to send message. Please try again.");
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Get conversation header info
    const getOtherUser = () => {
        if (!currentConv) return null;
        return currentConv.members?.find((m: any) => m && m.clerkId !== user?.id);
    };

    const otherUser = getOtherUser();
    const isGroup = currentConv?.isGroup;
    const headerName = isGroup ? (currentConv?.groupName ?? "Group Chat") : (otherUser?.name ?? "...");
    const headerAvatar = isGroup ? null : otherUser?.imageUrl;
    const headerInitials = (headerName || "").split(" ").map((w: string) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
    const isOtherOnline = !isGroup && otherUser?.isOnline;
    const memberCount = currentConv?.members?.length ?? 0;

    return (
        <div className="flex flex-col h-full bg-background">
            {/* Header */}
            <div className="h-16 px-4 border-b border-border flex items-center gap-3 bg-card/50 backdrop-blur-sm flex-shrink-0">
                {onBack && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                )}

                <div className="relative flex-shrink-0">
                    <Avatar className="h-9 w-9">
                        {headerAvatar && <AvatarImage src={headerAvatar} />}
                        <AvatarFallback
                            className={cn(
                                "text-sm font-medium",
                                isGroup ? "bg-purple-600 text-white" : "bg-primary text-primary-foreground"
                            )}
                        >
                            {isGroup ? <Users className="w-4 h-4" /> : headerInitials}
                        </AvatarFallback>
                    </Avatar>
                    {isOtherOnline && !isGroup && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-card" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{headerName}</p>
                    <p className="text-xs text-muted-foreground">
                        {isGroup
                            ? `${memberCount} members`
                            : isOtherOnline
                                ? "Online"
                                : "Offline"}
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 relative overflow-hidden">
                <div
                    className="h-full overflow-y-auto px-4 py-4"
                    onScroll={handleScroll}
                    ref={scrollAreaRef}
                >
                    {!messages ? (
                        // Loading skeleton
                        <div className="space-y-6">
                            {Array.from({ length: 8 }).map((_, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        "flex items-end gap-3",
                                        i % 2 === 0 ? "flex-row" : "flex-row-reverse"
                                    )}
                                >
                                    {i % 2 === 0 && <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />}
                                    <div className="space-y-1 max-w-[70%]">
                                        <Skeleton
                                            className={cn(
                                                "h-10 rounded-2xl",
                                                i % 2 === 0 ? "w-48 rounded-bl-none" : "w-64 rounded-br-none"
                                            )}
                                        />
                                        <Skeleton className="h-3 w-12 rounded mx-1" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : messages.length === 0 ? (
                        // Empty state
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                                <Avatar className="h-10 w-10">
                                    {headerAvatar && <AvatarImage src={headerAvatar} />}
                                    <AvatarFallback
                                        className={cn(
                                            "text-lg font-medium",
                                            isGroup ? "bg-purple-600 text-white" : "bg-primary text-primary-foreground"
                                        )}
                                    >
                                        {isGroup ? <Users className="w-5 h-5" /> : headerInitials}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <p className="text-base font-semibold text-foreground mb-1">{headerName}</p>
                            <p className="text-sm text-muted-foreground">
                                {isGroup
                                    ? "This is the beginning of your group conversation."
                                    : `This is the beginning of your conversation with ${headerName}.`}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">Say hello! 👋</p>
                        </div>
                    ) : (
                        <>
                            {messages.map((msg, idx) => {
                                const prevMsg = messages[idx - 1];
                                const isSameSenderAsPrev = prevMsg?.senderId === msg.senderId;
                                const timeDiff = prevMsg
                                    ? msg._creationTime - prevMsg._creationTime
                                    : Infinity;
                                const showAvatar = !isSameSenderAsPrev || timeDiff > 5 * 60 * 1000;

                                return (
                                    <MessageBubble
                                        key={msg._id}
                                        message={msg}
                                        isOwn={msg.senderId === currentUser._id}
                                        showAvatar={showAvatar}
                                        currentUserId={currentUser._id}
                                        isGroup={!!isGroup}
                                    />
                                );
                            })}

                            {/* Typing indicator */}
                            {typingUsers && typingUsers.length > 0 && (
                                <TypingIndicatorBar users={typingUsers.filter(Boolean) as any[]} />
                            )}

                            {/* Error state */}
                            {sendError && (
                                <div className="flex justify-end gap-2 mb-4 animate-in fade-in slide-in-from-bottom-2">
                                    <div className="flex flex-col items-end gap-1 max-w-[70%]">
                                        <div className="bg-destructive/10 border border-destructive/20 text-destructive-foreground px-3 py-2 rounded-2xl rounded-br-none text-sm relative group">
                                            <p className="opacity-70 line-through truncate">{sendError.text}</p>
                                            <div className="flex items-center gap-1.5 mt-1 text-[10px] font-medium text-destructive">
                                                <AlertCircle className="h-3 w-3" />
                                                Failed to send
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 px-2 text-xs gap-1 hover:bg-destructive/5 hover:text-destructive"
                                            onClick={() => handleSend(sendError.text)}
                                        >
                                            <RefreshCcw className="h-3 w-3" />
                                            Retry
                                        </Button>
                                    </div>
                                </div>
                            )}

                            <div ref={bottomRef} />
                        </>
                    )}
                </div>

                {/* Scroll to bottom button */}
                {showScrollButton && (
                    <button
                        onClick={scrollToBottom}
                        className={cn(
                            "absolute bottom-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium shadow-lg transition-all",
                            hasNewMessages
                                ? "bg-primary text-primary-foreground"
                                : "bg-card/90 text-foreground border border-border backdrop-blur-sm"
                        )}
                    >
                        <ChevronDown className="h-3 w-3" />
                        {hasNewMessages ? "↓ New messages" : "Scroll to bottom"}
                    </button>
                )}
            </div>

            {/* Input area */}
            <div className="px-4 py-3 border-t border-border bg-card/50 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                        <Input
                            id="message-input"
                            value={messageText}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder={`Message ${headerName}...`}
                            className="bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary rounded-xl pr-4 py-3 h-11"
                        />
                    </div>
                    <Button
                        onClick={() => handleSend()}
                        disabled={!messageText.trim() || isSending}
                        size="icon"
                        className={cn(
                            "h-11 w-11 rounded-xl flex-shrink-0 transition-all",
                            messageText.trim() && !isSending
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground cursor-not-allowed"
                        )}
                    >
                        {isSending ? (
                            <RefreshCcw className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
