"use client";

import { useMemo, useState, useEffect } from "react";
import { RigidBody } from "@react-three/rapier";
import { useTexture } from "@react-three/drei";
import { COLOR_LEVEL_OBSTACLE_1, COLOR_LEVEL_OBSTACLE_2, MAP_SIZE, HEALTH_ORB_MAX_COUNT, HEALTH_ORB_SPAWN_INTERVAL } from "@/components/game/constants";
import { generateMap, type GeneratedMap } from "@/components/game/mapGenerator";
import { getState, setState, RPC } from "playroomkit";
import { HealthOrb } from "@/components/game/HealthOrb";

export const Level = () => {
  const texture = useTexture({
    floor: "/textures/floor.png",
    wall: "/textures/wall.png",
  });

  // Generate map once per session (or use existing seed from Playroom)
  const map: GeneratedMap = useMemo(() => {
    // Check if map seed exists in shared state
    const existingSeed = getState("mapSeed");
    
    if (existingSeed) {
      // Use existing seed for consistency across players
      return generateMap(existingSeed);
    } else {
      // Generate new map and store seed
      const newMap = generateMap();
      setState("mapSeed", newMap.seed);
      // Also store spawn points for player access
      setState("spawnPoints", newMap.spawnPoints);
      return newMap;
    }
  }, []);

  const halfMap = MAP_SIZE / 2;
  
  // Health orb spawning system
  const [healthOrbs, setHealthOrbs] = useState<Array<{ id: string; position: [number, number, number] }>>([]);
  
  useEffect(() => {
    // Register RPC for orb pickup
    RPC.register("pickupHealthOrb", ({ orbId }: { orbId: string }) => {
      setHealthOrbs(prev => prev.filter(orb => orb.id !== orbId));
    });
    
    // Spawn orbs periodically
    const spawnOrb = () => {
      setHealthOrbs(prev => {
        if (prev.length >= HEALTH_ORB_MAX_COUNT) return prev;
        
        // Random position on map
        const x = (Math.random() - 0.5) * (MAP_SIZE - 20);
        const z = (Math.random() - 0.5) * (MAP_SIZE - 20);
        const y = 2; // Height above ground
        
        const newOrb = {
          id: `orb-${Date.now()}-${Math.random()}`,
          position: [x, y, z] as [number, number, number]
        };
        
        return [...prev, newOrb];
      });
    };
    
    // Initial spawn
    for (let i = 0; i < Math.min(3, HEALTH_ORB_MAX_COUNT); i++) {
      setTimeout(() => spawnOrb(), i * 1000);
    }
    
    // Periodic spawning
    const interval = setInterval(spawnOrb, HEALTH_ORB_SPAWN_INTERVAL * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <group>
      {/* Floor */}
      <RigidBody type="fixed" friction={2}>
        <mesh position={[0, -1, 0]} receiveShadow>
          <boxGeometry args={[MAP_SIZE, 2, MAP_SIZE]} />
          <meshStandardMaterial map={texture.floor} />
        </mesh>
      </RigidBody>

      {/* Boundary Walls */}
      <RigidBody type="fixed">
         {/* Back Wall */}
        <mesh position={[0, 5, -halfMap]} receiveShadow>
          <boxGeometry args={[MAP_SIZE, 10, 2]} />
          <meshStandardMaterial map={texture.wall} />
        </mesh>
         {/* Front Wall */}
         <mesh position={[0, 5, halfMap]} receiveShadow>
          <boxGeometry args={[MAP_SIZE, 10, 2]} />
          <meshStandardMaterial map={texture.wall} />
        </mesh>
         {/* Left Wall */}
         <mesh position={[-halfMap, 5, 0]} receiveShadow>
          <boxGeometry args={[2, 10, MAP_SIZE]} />
          <meshStandardMaterial map={texture.wall} />
        </mesh>
         {/* Right Wall */}
         <mesh position={[halfMap, 5, 0]} receiveShadow>
          <boxGeometry args={[2, 10, MAP_SIZE]} />
          <meshStandardMaterial map={texture.wall} />
        </mesh>
      </RigidBody>

      {/* Procedurally Generated Obstacles */}
      {map.obstacles.map((obstacle, index) => {
        const isPlatform = obstacle.type === "platform";
        const color = index % 2 === 0 ? COLOR_LEVEL_OBSTACLE_1 : COLOR_LEVEL_OBSTACLE_2;
        
        return (
          <RigidBody 
            key={`obstacle-${index}`} 
            type="fixed" 
            position={obstacle.position}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={obstacle.size} />
              <meshStandardMaterial 
                color={color} 
                opacity={isPlatform ? 0.7 : 1}
                transparent={isPlatform}
              />
            </mesh>
          </RigidBody>
        );
      })}

      {/* Spawn Point Markers (for debugging - can be removed later) */}
      {map.spawnPoints.map((spawn, index) => (
        <mesh key={`spawn-${index}`} position={spawn.position}>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshStandardMaterial color="#00ff00" wireframe />
        </mesh>
      ))}
      
      {/* Health Orbs */}
      {healthOrbs.map((orb) => (
        <HealthOrb
          key={orb.id}
          id={orb.id}
          position={orb.position}
          onPickup={(id) => setHealthOrbs(prev => prev.filter(o => o.id !== id))}
        />
      ))}
    </group>
  );
};
