"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import { myPlayer, RPC } from "playroomkit";
import * as THREE from "three";
import { SPEED_ORB_SIZE, SPEED_ORB_COLOR, SPEED_ORB_DURATION, SPEED_ORB_BOOST_MULTIPLIER } from "./constants";

interface SpeedOrbProps {
    position: [number, number, number];
    id: string;
    onPickup: (id: string) => void;
}

export const SpeedOrb = ({ position, id, onPickup }: SpeedOrbProps) => {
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
        
        setIsPickedUp(true);
        
        // Apply speed boost to player
        const boostEndTime = Date.now() + (SPEED_ORB_DURATION * 1000);
        myPlayer().setState("speedBoost", {
            active: true,
            multiplier: SPEED_ORB_BOOST_MULTIPLIER,
            endTime: boostEndTime
        });
        
        // Notify server to remove orb for all players
        RPC.call("pickupSpeedOrb", { orbId: id }, RPC.Mode.HOST);
        
        // Local callback
        onPickup(id);
    };
    
    if (isPickedUp) return null;
    
    return (
        <RigidBody 
            type="fixed" 
            position={position}
            sensor
            onIntersectionEnter={handlePickup}
        >
            <mesh ref={meshRef}>
                {/* Outer glow */}
                <sphereGeometry args={[SPEED_ORB_SIZE * 1.5, 16, 16]} />
                <meshBasicMaterial 
                    color={SPEED_ORB_COLOR} 
                    transparent 
                    opacity={0.3}
                />
                
                {/* Inner core */}
                <mesh>
                    <sphereGeometry args={[SPEED_ORB_SIZE, 16, 16]} />
                    <meshStandardMaterial 
                        color={SPEED_ORB_COLOR}
                        emissive={SPEED_ORB_COLOR}
                        emissiveIntensity={2}
                    />
                </mesh>
            </mesh>
        </RigidBody>
    );
};
