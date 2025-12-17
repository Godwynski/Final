"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

import * as THREE from "three";
import { type PlayerState } from "playroomkit";
import { CharacterModel } from "./CharacterModel";
import { NETWORK_POSITION_LERP_SPEED, NETWORK_ROTATION_LERP_SPEED, COLOR_WEAPON, PLAYER_START_HEALTH } from "@/components/game/constants";

export const NetworkPlayer = ({ player }: { player: PlayerState }) => {
    const ref = useRef<THREE.Group>(null);
    // const [color] = useState(() => '#' + Math.floor(Math.random()*16777215).toString(16)); // Random color

    // Debug logging for rotation
    // useFrame(() => {
    //     const r = player.getState("rot");
    //     if (Math.random() < 0.01) console.log("Player", player.id, "Rot:", r);  
    // });

    useFrame((state, delta) => {
        if (!ref.current) return;
        
        // Check if player is dead
        const health = player.getState("health") ?? PLAYER_START_HEALTH;
        const isDead = health <= 0;
        
        // Interpolate position
        const pos = player.getState("pos"); 
        if (pos) {
             const targetPos = new THREE.Vector3(pos.x, pos.y, pos.z);
             ref.current.position.lerp(targetPos, delta * NETWORK_POSITION_LERP_SPEED);
        }
        
        // Interpolate rotation (shortest path)
        const rot = player.getState("rot");
        if (typeof rot === "number" && !isDead) {
            const currentRotation = ref.current.rotation.y;
            const diff = rot - currentRotation;
            const shortestDiff = Math.atan2(Math.sin(diff), Math.cos(diff));
            
            ref.current.rotation.y = THREE.MathUtils.lerp(currentRotation, currentRotation + shortestDiff, delta * NETWORK_ROTATION_LERP_SPEED);
        }
        
        // If dead, tilt the model to show fallen state
        if (isDead) {
            ref.current.rotation.z = THREE.MathUtils.lerp(ref.current.rotation.z, Math.PI / 2, delta * 5);
        } else {
            ref.current.rotation.z = THREE.MathUtils.lerp(ref.current.rotation.z, 0, delta * 5);
        }
    });

    const health = player.getState("health") ?? PLAYER_START_HEALTH;
    const isDead = health <= 0;

    return (
        <group ref={ref} userData={{ playerId: player.id }}>
            <CharacterModel />
            
            {/* Gun visual - hide if dead */}
            {!isDead && (
                <mesh position={[0.4, 1.2, -0.5]}>
                    <boxGeometry args={[0.1, 0.1, 0.6]} />
                    <meshStandardMaterial color={COLOR_WEAPON} />
                </mesh>
            )}
            
            {/* Death indicator - skull icon above body */}
            {isDead && (
                <>
                    {/* Red glow sphere */}
                    <mesh position={[0, 2, 0]}>
                        <sphereGeometry args={[0.5, 16, 16]} />
                        <meshBasicMaterial 
                            color="#ff0000" 
                            transparent 
                            opacity={0.5}
                        />
                    </mesh>
                    
                    {/* Skull marker (simple X shape) */}
                    <group position={[0, 2.5, 0]}>
                        <mesh rotation={[0, 0, Math.PI / 4]}>
                            <boxGeometry args={[0.6, 0.1, 0.1]} />
                            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} />
                        </mesh>
                        <mesh rotation={[0, 0, -Math.PI / 4]}>
                            <boxGeometry args={[0.6, 0.1, 0.1]} />
                            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} />
                        </mesh>
                    </group>
                </>
            )}
        </group>
    );
};
