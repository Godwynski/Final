import { 
    WeaponType,
    PISTOL_DAMAGE,
    PISTOL_COOLDOWN,
    PISTOL_RECOIL_FORCE,
    PISTOL_RECOIL_RECOVERY,
    PISTOL_MAGAZINE_SIZE,
    PISTOL_RESERVE_AMMO,
    PISTOL_RELOAD_TIME,
    ASSAULT_RIFLE_DAMAGE,
    ASSAULT_RIFLE_COOLDOWN,
    ASSAULT_RIFLE_RECOIL_FORCE,
    ASSAULT_RIFLE_RECOIL_RECOVERY,
    ASSAULT_RIFLE_MAGAZINE_SIZE,
    ASSAULT_RIFLE_RESERVE_AMMO,
    ASSAULT_RIFLE_RELOAD_TIME,
    SNIPER_DAMAGE,
    SNIPER_COOLDOWN,
    SNIPER_RECOIL_FORCE,
    SNIPER_RECOIL_RECOVERY,
    SNIPER_MAGAZINE_SIZE,
    SNIPER_RESERVE_AMMO,
    SNIPER_RELOAD_TIME,
    ADS_FOV_PISTOL,
    ADS_FOV_ASSAULT,
    ADS_FOV_SNIPER
} from "./constants";

export interface WeaponStats {
    type: WeaponType;
    name: string;
    damage: number;
    cooldown: number;
    recoilForce: number;
    recoilRecovery: number;
    adsFov: number;
    magazineSize: number;
    reserveAmmo: number;
    reloadTime: number;
}

export const WEAPON_CONFIGS: Record<WeaponType, WeaponStats> = {
    [WeaponType.PISTOL]: {
        type: WeaponType.PISTOL,
        name: "Pistol",
        damage: PISTOL_DAMAGE,
        cooldown: PISTOL_COOLDOWN,
        recoilForce: PISTOL_RECOIL_FORCE,
        recoilRecovery: PISTOL_RECOIL_RECOVERY,
        adsFov: ADS_FOV_PISTOL,
        magazineSize: PISTOL_MAGAZINE_SIZE,
        reserveAmmo: PISTOL_RESERVE_AMMO,
        reloadTime: PISTOL_RELOAD_TIME
    },
    [WeaponType.ASSAULT_RIFLE]: {
        type: WeaponType.ASSAULT_RIFLE,
        name: "Assault Rifle",
        damage: ASSAULT_RIFLE_DAMAGE,
        cooldown: ASSAULT_RIFLE_COOLDOWN,
        recoilForce: ASSAULT_RIFLE_RECOIL_FORCE,
        recoilRecovery: ASSAULT_RIFLE_RECOIL_RECOVERY,
        adsFov: ADS_FOV_ASSAULT,
        magazineSize: ASSAULT_RIFLE_MAGAZINE_SIZE,
        reserveAmmo: ASSAULT_RIFLE_RESERVE_AMMO,
        reloadTime: ASSAULT_RIFLE_RELOAD_TIME
    },
    [WeaponType.SNIPER]: {
        type: WeaponType.SNIPER,
        name: "Sniper Rifle",
        damage: SNIPER_DAMAGE,
        cooldown: SNIPER_COOLDOWN,
        recoilForce: SNIPER_RECOIL_FORCE,
        recoilRecovery: SNIPER_RECOIL_RECOVERY,
        adsFov: ADS_FOV_SNIPER,
        magazineSize: SNIPER_MAGAZINE_SIZE,
        reserveAmmo: SNIPER_RESERVE_AMMO,
        reloadTime: SNIPER_RELOAD_TIME
    }
};
