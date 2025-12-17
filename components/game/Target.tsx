"use client";

import { useEffect, useState } from "react";
import { RigidBody } from "@react-three/rapier";
import { getState, setState } from "playroomkit";
import { TARGET_POLL_INTERVAL, TARGET_SIZE, TARGET_COLOR } from "@/components/game/constants";

interface TargetProps {
    position: [number, number, number];
    id: string; // Unique identifier for network sync
}

export const Target = ({ position, id }: TargetProps) => {
    // Use lazy initialization to check initial destroyed state
    const [isDestroyed, setIsDestroyed] = useState(() => {
        const destroyedTargets = getState("destroyedTargets") || {};
        return !!destroyedTargets[id];
    });

    // Listen for state changes (poll-based since Playroom doesn't have direct listeners for global state)
    useEffect(() => {
        const interval = setInterval(() => {
            const currentState = getState("destroyedTargets") || {};
            if (currentState[id] && !isDestroyed) {
                setIsDestroyed(true);
            }
        }, TARGET_POLL_INTERVAL); // Check every 100ms

        return () => clearInterval(interval);
    }, [id, isDestroyed]);

    // This function will be called by the Weapon when raycast hits this mesh
    const onHit = () => {
        // Update shared state so all players see the target as destroyed
        const destroyedTargets = getState("destroyedTargets") || {};
        setState("destroyedTargets", { ...destroyedTargets, [id]: true });
        setIsDestroyed(true);
    };

    if (isDestroyed) return null; // Remove from scene if destroyed

    return (
        <RigidBody type="fixed" position={position} colliders="cuboid">
            <mesh 
                userData={{ isTarget: true, onHit, targetId: id }}
                castShadow
            >
                <boxGeometry args={TARGET_SIZE} />
                <meshStandardMaterial color={TARGET_COLOR} />
            </mesh>
        </RigidBody>
    );
};
