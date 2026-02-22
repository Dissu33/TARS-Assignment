"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useEffect, useRef } from "react";

export function useUserSync() {
    const { user, isLoaded } = useUser();
    const upsertUser = useMutation(api.users.upsertUser);
    const setOnlineStatus = useMutation(api.users.setOnlineStatus);
    const syncedRef = useRef(false);

    useEffect(() => {
        if (!isLoaded || !user || syncedRef.current) return;

        const syncUser = async () => {
            await upsertUser({
                clerkId: user.id,
                name: user.fullName ?? user.username ?? user.emailAddresses[0]?.emailAddress ?? "Anonymous",
                email: user.emailAddresses[0]?.emailAddress ?? "",
                imageUrl: user.imageUrl,
            });
            syncedRef.current = true;
        };

        syncUser();
    }, [isLoaded, user, upsertUser]);

    // Handle online/offline status
    useEffect(() => {
        if (!isLoaded || !user) return;

        const handleVisibilityChange = () => {
            setOnlineStatus({
                clerkId: user.id,
                isOnline: !document.hidden,
            });
        };

        const handleBeforeUnload = () => {
            setOnlineStatus({
                clerkId: user.id,
                isOnline: false,
            });
        };

        // Set online when component mounts
        setOnlineStatus({ clerkId: user.id, isOnline: true });

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("beforeunload", handleBeforeUnload);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("beforeunload", handleBeforeUnload);
            setOnlineStatus({ clerkId: user.id, isOnline: false });
        };
    }, [isLoaded, user, setOnlineStatus]);
}
