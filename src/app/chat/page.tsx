"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState } from "react";
import { Sidebar } from "@/components/chat/Sidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { useUserSync } from "@/hooks/useUserSync";
import { MessageSquare } from "lucide-react";

export default function ChatPage() {
    const { user, isLoaded } = useUser();
    const [selectedConversationId, setSelectedConversationId] =
        useState<Id<"conversations"> | null>(null);
    const [mobileView, setMobileView] = useState<"sidebar" | "chat">("sidebar");

    useUserSync();

    const currentUser = useQuery(
        api.users.getUserByClerkId,
        user ? { clerkId: user.id } : "skip"
    );

    const handleSelectConversation = (id: Id<"conversations">) => {
        setSelectedConversationId(id);
        setMobileView("chat");
    };

    const handleBack = () => {
        setMobileView("sidebar");
    };

    if (!isLoaded || !currentUser) {
        return (
            <div className="h-screen flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center animate-pulse">
                        <MessageSquare className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
                    <p className="text-sm text-muted-foreground">Loading Tars Chat...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex overflow-hidden bg-background">
            {/* Sidebar - Desktop: always visible, Mobile: toggle */}
            <div
                className={`
          w-full md:w-80 lg:w-96 flex-shrink-0
          md:flex flex-col
          ${mobileView === "sidebar" ? "flex" : "hidden"}
          md:border-r md:border-border
        `}
            >
                <Sidebar
                    selectedConversationId={selectedConversationId}
                    onSelectConversation={handleSelectConversation}
                />
            </div>

            {/* Chat area */}
            <div
                className={`
          flex-1 flex flex-col min-w-0
          ${mobileView === "chat" ? "flex" : "hidden"}
          md:flex
        `}
            >
                {selectedConversationId ? (
                    <ChatArea
                        conversationId={selectedConversationId}
                        currentUser={currentUser}
                        onBack={handleBack}
                    />
                ) : (
                    // Empty state - no conversation selected
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                        <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mb-5">
                            <MessageSquare className="w-10 h-10 text-muted-foreground" />
                        </div>
                        <h2 className="text-xl font-semibold text-foreground mb-2">
                            Your messages
                        </h2>
                        <p className="text-sm text-muted-foreground max-w-xs">
                            Select a conversation from the sidebar or start a new one to begin chatting.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
