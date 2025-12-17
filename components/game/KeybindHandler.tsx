"use client";

import { useEffect } from "react";

export const KeybindHandler = () => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Prevent Ctrl+A (Select All), Ctrl+S (Save), Ctrl+D (Bookmark), F12 (DevTools)
            // Also Ctrl+P (Print), Ctrl+F (Find)
            if (
                (e.ctrlKey && (
                    e.key === 'a' || 
                    e.key === 's' || 
                    e.key === 'd' || 
                    e.key === 'p' || 
                    e.key === 'f'
                )) ||
                e.key === 'F12'
            ) {
                e.preventDefault();
                // e.stopPropagation(); // Optional: stop propagation if needed
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    return null;
};
