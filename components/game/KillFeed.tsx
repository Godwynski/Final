"use client";

import { useState, useEffect } from "react";
import { usePlayersList } from "playroomkit";
import { KILL_FEED_MAX_ENTRIES, KILL_FEED_ENTRY_DURATION } from "./constants";

interface KillFeedEntry {
    id: string;
    killer: string;
    victim: string;
    timestamp: number;
}

export const KillFeed = () => {
    const [entries, setEntries] = useState<KillFeedEntry[]>([]);
    const players = usePlayersList(true);
    
    // Monitor player deaths
    useEffect(() => {
        const checkDeaths = () => {
            for (const player of players) {
                const health = player.getState("health") ?? 100;
                const lastKiller = player.getState("lastKiller");
                const deathProcessed = player.getState("deathProcessed");
                
                if (health <= 0 && lastKiller && !deathProcessed) {
                    // Mark as processed
                    player.setState("deathProcessed", true);
                    
                    // Add to kill feed
                    const newEntry: KillFeedEntry = {
                        id: `${Date.now()}-${player.id}`,
                        killer: lastKiller,
                        victim: player.getProfile().name || "Player",
                        timestamp: Date.now()
                    };
                    
                    setEntries(prev => [newEntry, ...prev].slice(0, KILL_FEED_MAX_ENTRIES));
                }
            }
        };
        
        const interval = setInterval(checkDeaths, 100);
        return () => clearInterval(interval);
    }, [players]);
    
    // Remove old entries
    useEffect(() => {
        if (entries.length === 0) return;
        
        const timer = setTimeout(() => {
            const now = Date.now();
            setEntries(prev => prev.filter(e => now - e.timestamp < KILL_FEED_ENTRY_DURATION));
        }, 100);
        
        return () => clearTimeout(timer);
    }, [entries]);
    
    if (entries.length === 0) return null;
    
    return (
        <div className="absolute top-20 right-4 flex flex-col gap-2 pointer-events-none z-30">
            {entries.map((entry, index) => (
                <div 
                    key={entry.id}
                    className="bg-black/70 text-white px-4 py-2 rounded-lg backdrop-blur-sm flex items-center gap-2 text-sm font-semibold"
                    style={{
                        animation: `slideIn 0.3s ease-out, fadeOut 0.5s ease-in ${(KILL_FEED_ENTRY_DURATION - 500) / 1000}s forwards`,
                        opacity: 1 - (index * 0.15)
                    }}
                >
                    <span className="text-gray-300">{entry.killer}</span>
                    <span className="text-red-500">☠</span>
                    <span className="text-gray-300">{entry.victim}</span>
                </div>
            ))}
            
            <style jsx>{`
                @keyframes slideIn {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes fadeOut {
                    to {
                        opacity: 0;
                    }
                }
            `}</style>
        </div>
    );
};
