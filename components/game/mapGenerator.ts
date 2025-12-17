"use client";

import { 
    MAP_SIZE, 
    MAP_GRID_SIZE, 
    OBSTACLE_DENSITY,
    MIN_OBSTACLE_SIZE,
    MAX_OBSTACLE_SIZE,
    MIN_OBSTACLE_HEIGHT,
    MAX_OBSTACLE_HEIGHT,
    PLATFORM_CHANCE,
    PLATFORM_HEIGHT_MIN,
    PLATFORM_HEIGHT_MAX,
    SPAWN_POINT_COUNT,
    MIN_SPAWN_DISTANCE,
    SPAWN_HEIGHT
} from "./constants";

// Seeded random number generator for reproducible maps
class SeededRandom {
    private seed: number;

    constructor(seed: number) {
        this.seed = seed;
    }

    next(): number {
        this.seed = (this.seed * 9301 + 49297) % 233280;
        return this.seed / 233280;
    }

    range(min: number, max: number): number {
        return min + this.next() * (max - min);
    }

    int(min: number, max: number): number {
        return Math.floor(this.range(min, max + 1));
    }
}

export interface Obstacle {
    position: [number, number, number];
    size: [number, number, number];
    type: "box" | "platform";
}

export interface SpawnPoint {
    position: [number, number, number];
}

export interface GeneratedMap {
    obstacles: Obstacle[];
    spawnPoints: SpawnPoint[];
    seed: number;
}

export function generateMap(seed?: number): GeneratedMap {
    const mapSeed = seed ?? Math.floor(Math.random() * 1000000);
    const rng = new SeededRandom(mapSeed);
    
    const obstacles: Obstacle[] = [];
    const spawnPoints: SpawnPoint[] = [];
    
    // Generate grid-based obstacles
    const cellSize = MAP_SIZE / MAP_GRID_SIZE;
    const halfMap = MAP_SIZE / 2;
    
    for (let x = 0; x < MAP_GRID_SIZE; x++) {
        for (let z = 0; z < MAP_GRID_SIZE; z++) {
            // Skip center area for initial spawn
            const isCenterArea = Math.abs(x - MAP_GRID_SIZE / 2) < 1.5 && 
                                Math.abs(z - MAP_GRID_SIZE / 2) < 1.5;
            if (isCenterArea) continue;
            
            // Random chance to place obstacle
            if (rng.next() > OBSTACLE_DENSITY) continue;
            
            const isPlatform = rng.next() < PLATFORM_CHANCE;
            
            // Random size within cell
            const sizeX = rng.range(MIN_OBSTACLE_SIZE, Math.min(MAX_OBSTACLE_SIZE, cellSize));
            const sizeZ = rng.range(MIN_OBSTACLE_SIZE, Math.min(MAX_OBSTACLE_SIZE, cellSize));
            const sizeY = isPlatform 
                ? rng.range(PLATFORM_HEIGHT_MIN, PLATFORM_HEIGHT_MAX)
                : rng.range(MIN_OBSTACLE_HEIGHT, MAX_OBSTACLE_HEIGHT);
            
            // Position in world space
            const posX = (x * cellSize) - halfMap + rng.range(0, cellSize - sizeX);
            const posZ = (z * cellSize) - halfMap + rng.range(0, cellSize - sizeZ);
            const posY = sizeY / 2;
            
            obstacles.push({
                position: [posX, posY, posZ],
                size: [sizeX, sizeY, sizeZ],
                type: isPlatform ? "platform" : "box"
            });
        }
    }
    
    // Generate spawn points with distance validation
    const maxAttempts = 100;
    let attempts = 0;
    
    while (spawnPoints.length < SPAWN_POINT_COUNT && attempts < maxAttempts) {
        attempts++;
        
        const x = rng.range(-halfMap + 10, halfMap - 10);
        const z = rng.range(-halfMap + 10, halfMap - 10);
        const position: [number, number, number] = [x, SPAWN_HEIGHT, z];
        
        // Check distance from other spawn points
        let tooClose = false;
        for (const spawn of spawnPoints) {
            const dx = spawn.position[0] - x;
            const dz = spawn.position[2] - z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            
            if (distance < MIN_SPAWN_DISTANCE) {
                tooClose = true;
                break;
            }
        }
        
        if (!tooClose) {
            spawnPoints.push({ position });
        }
    }
    
    // Ensure we have at least a few spawn points
    if (spawnPoints.length < 4) {
        // Add fallback spawns in corners
        const offset = halfMap - 15;
        spawnPoints.push(
            { position: [offset, SPAWN_HEIGHT, offset] },
            { position: [-offset, SPAWN_HEIGHT, offset] },
            { position: [offset, SPAWN_HEIGHT, -offset] },
            { position: [-offset, SPAWN_HEIGHT, -offset] }
        );
    }
    
    return {
        obstacles,
        spawnPoints,
        seed: mapSeed
    };
}
