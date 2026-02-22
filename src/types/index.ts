import { Id, Doc } from "../../convex/_generated/dataModel";

export type User = Doc<"users">;
export type Conversation = Doc<"conversations"> & {
    members?: User[];
    lastMessage?: {
        content: string;
        senderId: Id<"users">;
        isDeleted?: boolean;
    };
    unreadCount: number;
};

export type Message = Doc<"messages"> & {
    sender?: User;
};

export type TypingIndicator = {
    userId: Id<"users">;
    name: string;
    lastTypedAt: number;
};
