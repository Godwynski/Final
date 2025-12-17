// ===========================================
// GAME TUNING PARAMETERS
// ===========================================
// All tunable constants in one place for easy balancing

// -------------------------------------------
// PLAYER
// -------------------------------------------
export const PLAYER_SPEED = 10;
export const PLAYER_JUMP_FORCE = 8;
export const PLAYER_START_HEALTH = 100;
export const PLAYER_CAMERA_HEIGHT = 1.5; // Camera offset above player position

// -------------------------------------------
// WEAPON TYPES & STATS
// -------------------------------------------
export enum WeaponType {
    PISTOL = "pistol",
    ASSAULT_RIFLE = "assault_rifle",
    SNIPER = "sniper"
}

// Pistol - Fast & Reliable Sidearm
export const PISTOL_DAMAGE = 20; // Good damage for backup
export const PISTOL_COOLDOWN = 0.3; // Slower semi-auto (~3.3 shots/sec)
export const PISTOL_RECOIL_FORCE = 0.1;
export const PISTOL_RECOIL_RECOVERY = 10;

// Assault Rifle - Full-Auto Spray "BRRRTT"
export const ASSAULT_RIFLE_DAMAGE = 6; // Low damage balanced for spray
export const ASSAULT_RIFLE_COOLDOWN = 0.12; // Slower full-auto (~8.3 shots/sec)
export const ASSAULT_RIFLE_RECOIL_FORCE = 0.05;
export const ASSAULT_RIFLE_RECOIL_RECOVERY = 8;

// Sniper Rifle - Precision High Damage
export const SNIPER_DAMAGE = 100; // One-shot kill potential
export const SNIPER_COOLDOWN = 2.0; // Slow bolt-action
export const SNIPER_RECOIL_FORCE = 0.5; // Heavy recoil
export const SNIPER_RECOIL_RECOVERY = 2;

// Ammo and Reload Settings
// Pistol - Quick & Plentiful
export const PISTOL_MAGAZINE_SIZE = 18; // Standard pistol mag
export const PISTOL_RESERVE_AMMO = 90; // 5 extra mags
export const PISTOL_RELOAD_TIME = 0.8; // Lightning quick reload

// Assault Rifle - Sustained Fire
export const ASSAULT_RIFLE_MAGAZINE_SIZE = 60; // Extended mag for spray
export const ASSAULT_RIFLE_RESERVE_AMMO = 300; // Lots of ammo
export const ASSAULT_RIFLE_RELOAD_TIME = 1.5; // Much faster reload

// Sniper - Limited Precision
export const SNIPER_MAGAZINE_SIZE = 6; // Small mag
export const SNIPER_RESERVE_AMMO = 30; // 5 extra mags
export const SNIPER_RELOAD_TIME = 2.5; // Faster but still feels heavy

// ADS (Aim Down Sights) Settings
export const ADS_FOV_PISTOL = 60; // Slight zoom
export const ADS_FOV_ASSAULT = 55; // Medium zoom
export const ADS_FOV_SNIPER = 20; // Heavy zoom (scope)
export const DEFAULT_FOV = 75; // Normal FOV

// Legacy weapon constants (for backward compatibility)
export const WEAPON_DAMAGE = ASSAULT_RIFLE_DAMAGE;
export const WEAPON_COOLDOWN = ASSAULT_RIFLE_COOLDOWN;
export const WEAPON_RECOIL_FORCE = ASSAULT_RIFLE_RECOIL_FORCE;
export const WEAPON_RECOIL_RECOVERY = ASSAULT_RIFLE_RECOIL_RECOVERY;

// Weapon sway (visual idle animation)
export const WEAPON_SWAY_X_AMPLITUDE = 0.02;
export const WEAPON_SWAY_Y_AMPLITUDE = 0.02;
export const WEAPON_SWAY_X_SPEED = 2;
export const WEAPON_SWAY_Y_SPEED = 4;

// Weapon position offsets
export const WEAPON_OFFSET_X = 0.5;
export const WEAPON_OFFSET_Y = -0.4;
export const WEAPON_OFFSET_Z = -0.5;

// -------------------------------------------
// COMBAT / UI FEEDBACK
// -------------------------------------------
export const LOW_HEALTH_THRESHOLD = 30; // Health level to show warning vignette
export const DAMAGE_FLASH_DURATION = 500; // ms - how long damage vignette shows
export const DAMAGE_CHECK_INTERVAL = 50; // ms - how often to check for new damage

// -------------------------------------------
// NETWORK SYNCHRONIZATION
// -------------------------------------------
export const NETWORK_POSITION_LERP_SPEED = 10; // How fast other players interpolate (higher = snappier)
export const NETWORK_ROTATION_LERP_SPEED = 15; // How fast rotation interpolates

// -------------------------------------------
// TARGET (Destructible Objects)
// -------------------------------------------
export const TARGET_POLL_INTERVAL = 100; // ms - how often to check destroyed state
export const TARGET_SIZE: [number, number, number] = [1, 1, 1];
export const TARGET_COLOR = "#ef4444";

// -------------------------------------------
// COLORS - Characters
// -------------------------------------------
export const COLOR_ROBOT_BODY = "#222";
export const COLOR_ROBOT_HEAD = "#444";
export const COLOR_ROBOT_EYE = "#0ff";
export const COLOR_ROBOT_JOINT = "#111";

// -------------------------------------------
// COLORS - Level
// -------------------------------------------
export const COLOR_LEVEL_OBSTACLE_1 = "orange";
export const COLOR_LEVEL_OBSTACLE_2 = "blue";
export const COLOR_WEAPON = "gray";

// -------------------------------------------
// HIT MARKER / COMBAT FEEDBACK
// -------------------------------------------
export const HITMARKER_DURATION = 200; // ms - how long hit marker shows
export const HITMARKER_SIZE = 20; // pixels
// Bot Settings
export const BOT_MAX_HEALTH = 100;
export const BOT_COUNT = 15; // Target number of bots
export const BOT_SPAWN_RADIUS = 80; // Spread across map
export const BOT_MOVE_SPEED = 3;
export const BOT_RESPAWN_DELAY = 3000; // ms

// World
export const GRAVITY = [0, -9.81, 0];
export const HITMARKER_COLOR = "#ffffff";
export const HITMARKER_KILL_COLOR = "#ef4444"; // Red for kill confirmation

export const KILL_CONFIRMATION_DURATION = 1000; // ms - how long kill text shows

// -------------------------------------------
// COOLDOWN INDICATOR
// -------------------------------------------
export const COOLDOWN_BAR_WIDTH = 60; // pixels
export const COOLDOWN_BAR_HEIGHT = 4; // pixels
export const COOLDOWN_BAR_COLOR = "#ffffff";
export const COOLDOWN_BAR_BG_COLOR = "rgba(255, 255, 255, 0.2)";

// -------------------------------------------
// MAP GENERATION
// -------------------------------------------
export const MAP_SIZE = 80; // Arena size (units)
export const MAP_GRID_SIZE = 8; // Grid divisions for obstacle placement
export const OBSTACLE_DENSITY = 0.3; // 0-1, how many grid cells have obstacles
export const MIN_OBSTACLE_SIZE = 2; // Minimum obstacle dimension
export const MAX_OBSTACLE_SIZE = 6; // Maximum obstacle dimension
export const MIN_OBSTACLE_HEIGHT = 2;
export const MAX_OBSTACLE_HEIGHT = 8;

// Platform generation
export const PLATFORM_CHANCE = 0.15; // Chance for elevated platforms
export const PLATFORM_HEIGHT_MIN = 3;
export const PLATFORM_HEIGHT_MAX = 6;

// -------------------------------------------
// SPAWN SYSTEM
// -------------------------------------------
export const SPAWN_POINT_COUNT = 8; // Number of spawn points to generate
export const MIN_SPAWN_DISTANCE = 15; // Minimum distance between spawns
export const MIN_SPAWN_DISTANCE_FROM_PLAYERS = 10; // Min distance from active players
export const SPAWN_HEIGHT = 5; // Height above ground to spawn
export const RESPAWN_TIMER = 3; // Seconds before respawn
export const SPAWN_INVULNERABILITY_TIME = 2; // Seconds of protection after spawn

// -------------------------------------------
// HEALTH ORBS
// -------------------------------------------
export const HEALTH_ORB_MAX_COUNT = 5; // Maximum orbs on map at once
export const HEALTH_ORB_SPAWN_INTERVAL = 30; // Seconds between orb spawns
export const HEALTH_ORB_HEAL_AMOUNT = 30; // Health restored on pickup
export const HEALTH_ORB_SIZE = 0.8; // Visual size
export const HEALTH_ORB_COLOR = "#00ff88"; // Green glow

// -------------------------------------------
// SPEED BOOST ORBS
// -------------------------------------------
export const SPEED_ORB_MAX_COUNT = 3; // Maximum speed orbs on map at once
export const SPEED_ORB_SPAWN_INTERVAL = 45; // Seconds between orb spawns
export const SPEED_ORB_SIZE = 0.8; // Visual size
export const SPEED_ORB_COLOR = "#ffaa00"; // Orange/yellow glow
export const SPEED_ORB_BOOST_MULTIPLIER = 1.5; // 50% speed increase
export const SPEED_ORB_DURATION = 8; // Seconds of speed boost

// -------------------------------------------
// KILL FEED
// -------------------------------------------
export const KILL_FEED_MAX_ENTRIES = 5; // Max kill messages shown
export const KILL_FEED_ENTRY_DURATION = 5000; // ms - how long each entry shows
