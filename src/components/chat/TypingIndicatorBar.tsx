"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface TypingIndicatorProps {
    users: {
        _id: any;
        name: string;
        imageUrl?: string;
    }[];
}

export function TypingIndicatorBar({ users }: TypingIndicatorProps) {
    if (users.length === 0) return null;

    const names = users.map((u) => u?.name?.split(" ")[0] ?? "Someone");
    let label = "";
    if (names.length === 1) label = `${names[0]} is typing`;
    else if (names.length === 2) label = `${names[0]} and ${names[1]} are typing`;
    else label = "Several people are typing";

    return (
        <div className="flex items-end gap-2 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Avatar className="h-7 w-7 flex-shrink-0">
                {users[0]?.imageUrl && <AvatarImage src={users[0].imageUrl} />}
                <AvatarFallback className="bg-primary text-primary-foreground text-[10px]">
                    {(users[0]?.name ?? "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}
                </AvatarFallback>
            </Avatar>

            <div className="flex items-center gap-2 bg-card border border-border rounded-2xl rounded-bl-sm px-3 py-2">
                <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" />
                </div>
                <span className="text-xs text-muted-foreground font-medium italic">{label}</span>
            </div>
        </div>
    );
}
