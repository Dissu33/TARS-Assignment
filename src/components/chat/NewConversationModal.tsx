"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, X, Users, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface NewConversationModalProps {
    open: boolean;
    onClose: () => void;
    currentUser: {
        _id: Id<"users">;
        clerkId: string;
        name: string;
    };
    onSelectConversation: (id: Id<"conversations">) => void;
}

export function NewConversationModal({
    open,
    onClose,
    currentUser,
    onSelectConversation,
}: NewConversationModalProps) {
    const { user } = useUser();
    const [searchQuery, setSearchQuery] = useState("");
    const [isGroup, setIsGroup] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<{ _id: Id<"users">; name: string }[]>([]);
    const [groupName, setGroupName] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const users = useQuery(api.users.getAllUsers, {
        currentClerkId: user?.id ?? "",
        searchQuery,
    });

    const getOrCreateConversation = useMutation(api.conversations.getOrCreateConversation);
    const createGroup = useMutation(api.conversations.createGroupConversation);

    const handleSelectUser = (selectedUser: { _id: Id<"users">; name: string; imageUrl?: string; isOnline: boolean; email: string }) => {
        if (!isGroup) {
            // Direct message - open immediately
            handleOpenDM(selectedUser);
            return;
        }

        // Group mode - toggle selection
        const alreadySelected = selectedUsers.find((u) => u._id === selectedUser._id);
        if (alreadySelected) {
            setSelectedUsers((prev) => prev.filter((u) => u._id !== selectedUser._id));
        } else {
            setSelectedUsers((prev) => [...prev, selectedUser]);
        }
    };

    const handleOpenDM = async (targetUser: { _id: Id<"users"> }) => {
        setIsCreating(true);
        try {
            const convId = await getOrCreateConversation({
                currentUserId: currentUser._id,
                otherUserId: targetUser._id,
            });
            onSelectConversation(convId);
            handleClose();
        } catch (err) {
            console.error("Failed to create conversation:", err);
            toast.error("Could not start conversation. Please try again.");
        } finally {
            setIsCreating(false);
        }
    };

    const handleCreateGroup = async () => {
        if (selectedUsers.length < 2 || !groupName.trim()) return;
        setIsCreating(true);
        try {
            const convId = await createGroup({
                creatorId: currentUser._id,
                memberIds: selectedUsers.map((u) => u._id),
                groupName: groupName.trim(),
            });
            onSelectConversation(convId);
            handleClose();
        } catch (err) {
            console.error("Failed to create group:", err);
            toast.error("Could not create group. Please try again.");
        } finally {
            setIsCreating(false);
        }
    };

    const handleClose = () => {
        setSearchQuery("");
        setIsGroup(false);
        setSelectedUsers([]);
        setGroupName("");
        onClose();
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />
            <div className="relative bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[80vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <h2 className="text-base font-semibold text-foreground">
                        {isGroup ? "New Group Chat" : "New Message"}
                    </h2>
                    <div className="flex items-center gap-2">
                        <Button
                            variant={isGroup ? "default" : "ghost"}
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => {
                                setIsGroup(!isGroup);
                                setSelectedUsers([]);
                            }}
                        >
                            <Users className="h-3 w-3 mr-1" />
                            Group
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleClose}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Group Name Input */}
                {isGroup && (
                    <div className="p-3 border-b border-border">
                        <Input
                            placeholder="Group name..."
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            className="bg-muted border-0 focus-visible:ring-1"
                        />
                    </div>
                )}

                {/* Selected users */}
                {isGroup && selectedUsers.length > 0 && (
                    <div className="px-3 py-2 flex flex-wrap gap-1.5 border-b border-border">
                        {selectedUsers.map((u) => (
                            <span
                                key={u._id}
                                className="flex items-center gap-1 bg-primary/20 text-primary text-xs px-2 py-1 rounded-full"
                            >
                                {u.name}
                                <button onClick={() => setSelectedUsers((prev) => prev.filter((x) => x._id !== u._id))}>
                                    <X className="h-2.5 w-2.5" />
                                </button>
                            </span>
                        ))}
                    </div>
                )}

                {/* Search */}
                <div className="p-3 border-b border-border">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search people..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 bg-muted border-0 focus-visible:ring-1"
                        />
                    </div>
                </div>

                {/* User list */}
                <ScrollArea className="flex-1 min-h-0">
                    {!users ? (
                        <div className="p-3 space-y-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3">
                                    <Skeleton className="h-9 w-9 rounded-full flex-shrink-0" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-3/4 rounded" />
                                        <Skeleton className="h-3 w-1/2 rounded" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : users.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                            <Search className="w-8 h-8 text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">
                                {searchQuery ? `No users found for "${searchQuery}"` : "No other users yet"}
                            </p>
                        </div>
                    ) : (
                        <div className="p-2 space-y-0.5">
                            {users.map((u) => {
                                const isSelected = selectedUsers.some((s) => s._id === u._id);
                                const initials = u.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
                                return (
                                    <button
                                        key={u._id}
                                        onClick={() => handleSelectUser(u)}
                                        disabled={isCreating}
                                        className={cn(
                                            "w-full flex items-center gap-3 p-2.5 rounded-xl transition-colors",
                                            isSelected
                                                ? "bg-primary/15 text-foreground"
                                                : "hover:bg-accent text-foreground",
                                            isCreating && "opacity-50 cursor-not-allowed"
                                        )}
                                    >
                                        <div className="relative flex-shrink-0">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={u.imageUrl} />
                                                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                                    {initials}
                                                </AvatarFallback>
                                            </Avatar>
                                            {u.isOnline && (
                                                <span className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 rounded-full border-2 border-card" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0 text-left">
                                            <p className="text-sm font-medium truncate">{u.name}</p>
                                            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                        </div>
                                        {isGroup && isSelected ? (
                                            <Check className="h-4 w-4 text-primary flex-shrink-0" />
                                        ) : !isGroup && isCreating ? (
                                            <Loader2 className="h-4 w-4 text-primary animate-spin flex-shrink-0" />
                                        ) : u.isOnline ? (
                                            <span className={cn("text-xs text-green-500", isGroup && isSelected ? "hidden" : "")}>
                                                Online
                                            </span>
                                        ) : null}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </ScrollArea>

                {/* Group create button */}
                {isGroup && (
                    <div className="p-3 border-t border-border">
                        <Button
                            className="w-full"
                            disabled={selectedUsers.length < 2 || !groupName.trim() || isCreating}
                            onClick={handleCreateGroup}
                        >
                            {isCreating ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : null}
                            Create Group ({selectedUsers.length} members)
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
