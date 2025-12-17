"use client";

import { MIN_SPAWN_DISTANCE_FROM_PLAYERS } from "./constants";
import type { SpawnPoint } from "./mapGenerator";

export interface PlayerPosition {
    x: number;
    y: number;
    z: number;
}

/**
 * Find the best spawn point that's furthest from active players
 */
export function findBestSpawn(
    spawnPoints: SpawnPoint[],
    activePlayers: PlayerPosition[]
): SpawnPoint {
    if (spawnPoints.length === 0) {
        // Fallback spawn
        return { position: [0, 5, 0] };
    }
    
    if (activePlayers.length === 0) {
        // No players, return random spawn
        return spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
    }
    
    let bestSpawn = spawnPoints[0];
    let maxMinDistance = 0;
    
    for (const spawn of spawnPoints) {
        // Find minimum distance to any player
        let minDistance = Infinity;
        
        for (const player of activePlayers) {
            const dx = spawn.position[0] - player.x;
            const dz = spawn.position[2] - player.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            
            if (distance < minDistance) {
                minDistance = distance;
            }
        }
        
        // Pick spawn with maximum minimum distance (furthest from all players)
        if (minDistance > maxMinDistance) {
            maxMinDistance = minDistance;
            bestSpawn = spawn;
        }
    }
    
    return bestSpawn;
}

/**
 * Check if a spawn point is safe (far enough from other players)
 */
export function isSpawnSafe(
    spawn: SpawnPoint,
    activePlayers: PlayerPosition[]
): boolean {
    for (const player of activePlayers) {
        const dx = spawn.position[0] - player.x;
        const dz = spawn.position[2] - player.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        
        if (distance < MIN_SPAWN_DISTANCE_FROM_PLAYERS) {
            return false;
        }
    }
    
    return true;
}

/**
 * Get a random spawn point
 */
export function getRandomSpawnPoint(spawnPoints: SpawnPoint[]): SpawnPoint {
    if (spawnPoints.length === 0) {
        return { position: [0, 5, 0] };
    }
    
    return spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
}
