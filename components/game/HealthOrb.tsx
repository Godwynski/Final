"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import { myPlayer, RPC } from "playroomkit";
import * as THREE from "three";
import { HEALTH_ORB_SIZE, HEALTH_ORB_COLOR, HEALTH_ORB_HEAL_AMOUNT, PLAYER_START_HEALTH } from "./constants";

interface HealthOrbProps {
    position: [number, number, number];
    id: string;
    onPickup: (id: string) => void;
}

export const HealthOrb = ({ position, id, onPickup }: HealthOrbProps) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const [isPickedUp, setIsPickedUp] = useState(false);
    
    // Floating animation
    useFrame((state) => {
        if (meshRef.current && !isPickedUp) {
            meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2) * 0.2;
            meshRef.current.rotation.y += 0.02;
        }
    });
    
    const handlePickup = () => {
        if (isPickedUp) return;
        
        const currentHealth = myPlayer().getState("health") ?? PLAYER_START_HEALTH;
        
        // Don't pick up if already at full health
        if (currentHealth >= PLAYER_START_HEALTH) return;
        
        setIsPickedUp(true);
        
        // Heal player
        const newHealth = Math.min(currentHealth + HEALTH_ORB_HEAL_AMOUNT, PLAYER_START_HEALTH);
        myPlayer().setState("health", newHealth);
        
        // Notify server to remove orb for all players
        RPC.call("pickupHealthOrb", { orbId: id }, RPC.Mode.HOST);
        
        // Local callback
        onPickup(id);
    };
    
    if (isPickedUp) return null;
    
    return (
        <RigidBody
            type="fixed"
            position={position}
            sensor
            onIntersectionEnter={(e) => {
                // Check if player collided
                const userData = e.other.rigidBody?.userData as { isPlayer?: boolean } | undefined;
                if (userData?.isPlayer) {
                    handlePickup();
                }
            }}
        >
            <mesh ref={meshRef} userData={{ isHealthOrb: true }}>
                {/* Outer glow */}
                <sphereGeometry args={[HEALTH_ORB_SIZE * 1.5, 16, 16]} />
                <meshBasicMaterial 
                    color={HEALTH_ORB_COLOR} 
                    transparent 
                    opacity={0.3}
                />
                
                {/* Inner core */}
                <mesh>
                    <sphereGeometry args={[HEALTH_ORB_SIZE, 16, 16]} />
                    <meshStandardMaterial 
                        color={HEALTH_ORB_COLOR}
                        emissive={HEALTH_ORB_COLOR}
                        emissiveIntensity={2}
                    />
                </mesh>
            </mesh>
        </RigidBody>
    );
};
