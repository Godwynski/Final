import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RigidBody } from "@react-three/rapier";
import { isHost, RPC, useMultiplayerState } from "playroomkit";
import { BOT_MAX_HEALTH, BOT_MOVE_SPEED } from "./constants";

interface BotProps {
    id: string;
    position: [number, number, number];
}

interface BotState {
    id: string;
    position: [number, number, number];
    health: number;
}

const EXTENT = 40; // Map extent for random movement
const BOT_CHANGE_DIR_TIME = 2; // Seconds

export const Bot = ({ id, position }: BotProps) => {
    const meshRef = useRef<THREE.Mesh>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bodyRef = useRef<any>(null);
    const [targetPos, setTargetPos] = useState<THREE.Vector3 | null>(null);
    const lastChangeDir = useRef(0);
    
    // Health State from Playroom (synced)
    const [bots] = useMultiplayerState<BotState[]>("bots", []);
    const myBotState = bots.find((b) => b.id === id);
    const health = myBotState?.health ?? BOT_MAX_HEALTH;

    // Host Logic for Movement
    useFrame((state) => {
        if (!isHost()) return;
        if (!bodyRef.current) return;
        
        const now = state.clock.elapsedTime;
        
        // Pick new random target every few seconds
        if (!targetPos || now - lastChangeDir.current > BOT_CHANGE_DIR_TIME) {
            const x = (Math.random() - 0.5) * 2 * EXTENT;
            const z = (Math.random() - 0.5) * 2 * EXTENT;
            setTargetPos(new THREE.Vector3(x, 0, z));
            lastChangeDir.current = now;
        }
        
        if (targetPos) {
            const currentPos = bodyRef.current.translation();
            const direction = new THREE.Vector3(targetPos.x - currentPos.x, 0, targetPos.z - currentPos.z).normalize();
            
            // Move bot
            bodyRef.current.setLinvel({ 
                x: direction.x * BOT_MOVE_SPEED, 
                y: bodyRef.current.linvel().y, 
                z: direction.z * BOT_MOVE_SPEED 
            }, true);
        }
    });

    const handleHit = () => {
         // Logic to damage bot
        //  console.log("Bot hit!", id);
         // Call RPC to damage bot (handled by Host or Level)
         RPC.call("damageBot", { botId: id, amount: 20 }, RPC.Mode.ALL);
    };

    // Color based on health (Red -> Dark Red)
    // or Scale?
    const healthPercent = health / BOT_MAX_HEALTH;
    const color = new THREE.Color().setHSL(0, 1, 0.5 * healthPercent);

    return (
        <RigidBody 
            ref={bodyRef} 
            position={position} 
            enabledRotations={[false, false, false]}
            type={isHost() ? "dynamic" : "kinematicPosition"} 
            lockRotations
            colliders="cuboid"
            userData={{ 
                isBot: true,
                onHit: handleHit 
            }}
        >
            <mesh 
                ref={meshRef} 
                castShadow 
                receiveShadow
                userData={{
                    isBot: true,
                    onHit: handleHit,
                    playerId: id // For potential identification
                }}
            >
                <boxGeometry args={[1, 1.8, 1]} />
                <meshStandardMaterial color={color} />
            </mesh>
            
            {/* Health Bar (Simple Billboard above head) */}
            <group position={[0, 1.2, 0]}>
                <mesh>
                    <planeGeometry args={[1, 0.1]} />
                    <meshBasicMaterial color="gray" />
                </mesh>
                <mesh position={[(-0.5 + 0.5 * healthPercent), 0, 0.01]}>
                    <planeGeometry args={[healthPercent, 0.08]} />
                    <meshBasicMaterial color="#00ff00" />
                </mesh>
            </group>

            {/* Eyes */}
            <mesh position={[0, 0.5, 0.4]}>
                <boxGeometry args={[0.6, 0.2, 0.2]} />
                <meshStandardMaterial color="black" />
            </mesh>
        </RigidBody>
    );
};
