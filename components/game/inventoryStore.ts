"use client";

import { create } from "zustand";
import { WeaponType } from "./constants";
import { WEAPON_CONFIGS } from "./weaponTypes";

interface WeaponAmmo {
    currentAmmo: number;
    reserveAmmo: number;
}

interface InventoryStore {
    currentWeapon: WeaponType;
    availableWeapons: WeaponType[];
    isADS: boolean; // Aim Down Sights
    isReloading: boolean;
    reloadProgress: number; // 0-1
    isCooldown: boolean; // Weapon is in cooldown (just shot)
    ammo: Record<WeaponType, WeaponAmmo>;
    
    // Actions
    switchWeapon: (weapon: WeaponType) => void;
    setADS: (ads: boolean) => void;
    shoot: () => boolean; // Returns true if shot was fired
    startReload: () => void;
    finishReload: () => void;
    updateReloadProgress: (progress: number) => void;
    setCooldown: (cooldown: boolean) => void;
}

// Initialize ammo for all weapons
const initializeAmmo = (): Record<WeaponType, WeaponAmmo> => {
    const ammo = {} as Record<WeaponType, WeaponAmmo>;
    Object.values(WeaponType).forEach((weaponType) => {
        const config = WEAPON_CONFIGS[weaponType];
        ammo[weaponType] = {
            currentAmmo: config.magazineSize,
            reserveAmmo: config.reserveAmmo
        };
    });
    return ammo;
};

export const useInventoryStore = create<InventoryStore>((set, get) => ({
    currentWeapon: WeaponType.PISTOL,
    availableWeapons: [WeaponType.PISTOL, WeaponType.ASSAULT_RIFLE, WeaponType.SNIPER],
    isADS: false,
    isReloading: false,
    reloadProgress: 0,
    isCooldown: false,
    ammo: initializeAmmo(),
    
    switchWeapon: (weapon) => set({ 
        currentWeapon: weapon, 
        isADS: false,
        isReloading: false,
        reloadProgress: 0
    }),
    
    setADS: (ads) => {
        const state = get();
        // Can't ADS while reloading or in cooldown
        if ((state.isReloading || state.isCooldown) && ads) return;
        set({ isADS: ads });
    },
    
    setCooldown: (cooldown) => set({ isCooldown: cooldown }),
    
    shoot: () => {
        const state = get();
        const currentAmmo = state.ammo[state.currentWeapon].currentAmmo;
        
        // Can't shoot if reloading or out of ammo
        if (state.isReloading || currentAmmo <= 0) return false;
        
        // Decrement ammo
        set((state) => ({
            ammo: {
                ...state.ammo,
                [state.currentWeapon]: {
                    ...state.ammo[state.currentWeapon],
                    currentAmmo: state.ammo[state.currentWeapon].currentAmmo - 1
                }
            }
        }));
        
        return true;
    },
    
    startReload: () => {
        const state = get();
        const weaponAmmo = state.ammo[state.currentWeapon];
        const config = WEAPON_CONFIGS[state.currentWeapon];
        
        // Can't reload if already reloading, magazine is full, or no reserve ammo
        if (state.isReloading || weaponAmmo.currentAmmo >= config.magazineSize || weaponAmmo.reserveAmmo <= 0) {
            return;
        }
        
        set({ isReloading: true, reloadProgress: 0, isADS: false });
    },
    
    finishReload: () => {
        const state = get();
        const weaponAmmo = state.ammo[state.currentWeapon];
        const config = WEAPON_CONFIGS[state.currentWeapon];
        
        // Calculate how many rounds to reload
        const neededAmmo = config.magazineSize - weaponAmmo.currentAmmo;
        const ammoToReload = Math.min(neededAmmo, weaponAmmo.reserveAmmo);
        
        set((state) => ({
            isReloading: false,
            reloadProgress: 0,
            ammo: {
                ...state.ammo,
                [state.currentWeapon]: {
                    currentAmmo: state.ammo[state.currentWeapon].currentAmmo + ammoToReload,
                    reserveAmmo: state.ammo[state.currentWeapon].reserveAmmo - ammoToReload
                }
            }
        }));
    },
    
    updateReloadProgress: (progress) => set({ reloadProgress: progress })
}));
