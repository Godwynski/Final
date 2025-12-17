"use client";

import { create } from "zustand";

// Combat event store for UI feedback
interface CombatState {
    // Hit marker
    showHitMarker: boolean;
    isKill: boolean;
    lastHitTime: number;
    
    // Kill confirmation
    showKillConfirm: boolean;
    
    // Weapon cooldown
    cooldownProgress: number; // 0 = ready, 1 = just fired
    
    // Actions
    registerHit: (isKill?: boolean) => void;
    setCooldown: (progress: number) => void;
    clearHitMarker: () => void;
    clearKillConfirm: () => void;
}

export const useCombatStore = create<CombatState>((set) => ({
    showHitMarker: false,
    isKill: false,
    lastHitTime: 0,
    showKillConfirm: false,
    cooldownProgress: 0,
    
    registerHit: (isKill = false) => set({
        showHitMarker: true,
        isKill,
        lastHitTime: Date.now(),
        showKillConfirm: isKill // Set kill confirm immediately if it's a kill
    }),
    
    setCooldown: (progress) => set({ cooldownProgress: progress }),
    
    clearHitMarker: () => set({ showHitMarker: false, isKill: false }),
    
    clearKillConfirm: () => set({ showKillConfirm: false })
}));
