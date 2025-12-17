"use client";

import { useMemo, useState, useEffect } from "react";
import { RigidBody } from "@react-three/rapier";
import { useTexture } from "@react-three/drei";
import { 
    MAP_SIZE, 
    HEALTH_ORB_MAX_COUNT, 
    HEALTH_ORB_SPAWN_INTERVAL, 
    SPEED_ORB_MAX_COUNT, 
    SPEED_ORB_SPAWN_INTERVAL,
    BOT_COUNT,
    BOT_SPAWN_RADIUS,
    BOT_MAX_HEALTH
} from "@/components/game/constants";
import { generateMap, type GeneratedMap } from "@/components/game/mapGenerator";
import { getState, setState, RPC, isHost, useMultiplayerState } from "playroomkit";
import { HealthOrb } from "@/components/game/HealthOrb";
import { useFrame } from "@react-three/fiber";
import { SpeedOrb } from "@/components/game/SpeedOrb";
import { Bot } from "@/components/game/Bot";

// Bot State Interface
interface BotState {
  id: string;
  position: [number, number, number];
  health: number;
}

export const Level = () => {
  const texture = useTexture({
    floor: "/textures/floor.png",
    wall: "/textures/wall.png",
    box1: "/textures/box1.png",
    box2: "/textures/box2.png",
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
  
  // Speed orb spawning system
  const [speedOrbs, setSpeedOrbs] = useState<Array<{ id: string; position: [number, number, number] }>>([]);
  
  // Bot spawning system
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [bots, setBots] = useMultiplayerState<BotState[]>("bots", []);
  
  useEffect(() => {
     // RPC for damaging bots
     RPC.register("damageBot", async ({ botId, amount }) => {
         if (!isHost()) return; // Only host updates state
         
         const currentBots = (getState("bots") || []) as BotState[];
         const updatedBots = currentBots.map((b) => {
             if (b.id === botId) {
                 return { ...b, health: b.health - amount };
             }
             return b;
         });
         
         // Remove dead bots? Or mark them?
         // Let's filter out dead bots to "kill" them.
         const livingBots = updatedBots.filter((b) => b.health > 0);
         setState("bots", livingBots);
     });
  }, []);

  // Bot Manager (Host Only)
  useFrame(() => {
      if (!isHost()) return;
      
      const currentBots = getState("bots") || [];
      const now = Date.now();
      
      // Respawn logic
      if (currentBots.length < BOT_COUNT) {
          // Check if we should spawn (throttle it)
           // Just spawn one if missing
           const id = `bot_${now}_${Math.random()}`;
           const angle = Math.random() * Math.PI * 2;
           const radius = Math.random() * BOT_SPAWN_RADIUS;
           const x = Math.sin(angle) * radius;
           const z = Math.cos(angle) * radius;
           
           const newBot = { 
               id, 
               position: [x, 5, z],
               health: BOT_MAX_HEALTH
           };
           
           setState("bots", [...currentBots, newBot]);
      }
  });

  useEffect(() => {
    // Register RPC for orb pickup
    RPC.register("pickupHealthOrb", async ({ orbId }: { orbId: string }) => {
        // ... existing RPC ...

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
  
  useEffect(() => {
    // Register RPC for speed orb pickup
    RPC.register("pickupSpeedOrb", async ({ orbId }: { orbId: string }) => {
      setSpeedOrbs(prev => prev.filter(orb => orb.id !== orbId));
    });
    
    // Spawn speed orbs periodically
    const spawnSpeedOrb = () => {
      setSpeedOrbs(prev => {
        if (prev.length >= SPEED_ORB_MAX_COUNT) return prev;
        
        // Random position on map
        const x = (Math.random() - 0.5) * (MAP_SIZE - 20);
        const z = (Math.random() - 0.5) * (MAP_SIZE - 20);
        const y = 2; // Height above ground
        
        const newOrb = {
          id: `speed-orb-${Date.now()}-${Math.random()}`,
          position: [x, y, z] as [number, number, number]
        };
        
        return [...prev, newOrb];
      });
    };
    
    // Initial spawn
    for (let i = 0; i < Math.min(2, SPEED_ORB_MAX_COUNT); i++) {
      setTimeout(() => spawnSpeedOrb(), i * 1500);
    }
    
    // Periodic spawning
    const speedInterval = setInterval(spawnSpeedOrb, SPEED_ORB_SPAWN_INTERVAL * 1000);
    return () => clearInterval(speedInterval);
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
        const useTexture = index % 2 === 0;
        const boxTexture = useTexture ? texture.box1 : texture.box2;
        
        return (
          <RigidBody 
            key={`obstacle-${index}`} 
            type="fixed" 
            position={obstacle.position}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={obstacle.size} />
              <meshStandardMaterial 
                map={boxTexture}
                opacity={isPlatform ? 0.7 : 1}
                transparent={isPlatform}
              />
            </mesh>
          </RigidBody>
        );
      })}

      {/* Bots */}
      {bots.map((bot) => (
          <Bot key={bot.id} id={bot.id} position={bot.position as [number, number, number]} />
      ))}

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
      
      {/* Speed Orbs */}
      {speedOrbs.map((orb) => (
        <SpeedOrb
          key={orb.id}
          id={orb.id}
          position={orb.position}
          onPickup={(id) => setSpeedOrbs(prev => prev.filter(o => o.id !== id))}
        />
      ))}
    </group>
  );
};
