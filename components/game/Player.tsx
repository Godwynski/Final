"use client";

import { useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import { CapsuleCollider, RigidBody, RapierRigidBody } from "@react-three/rapier";
import { Weapon } from "@/components/game/Weapon";
import { myPlayer, RPC, getState as getPlayroomState } from "playroomkit";

import { PLAYER_SPEED, PLAYER_JUMP_FORCE, PLAYER_START_HEALTH, PLAYER_CAMERA_HEIGHT, SPAWN_INVULNERABILITY_TIME } from "@/components/game/constants";
import { DamagePayload } from "@/components/game/types";

// const SPEED = 10;
// const JUMP_FORCE = 8;

export const Player = () => {
    const rigidBodyRef = useRef<RapierRigidBody>(null);
    const [, getKeys] = useKeyboardControls();
    
    // Spawn state - use lazy initialization to avoid setState in effect
    const [spawnPosition] = useState<[number, number, number]>(() => {
        const spawnPoints = getPlayroomState("spawnPoints") || [];
        if (spawnPoints.length > 0) {
            // For initial spawn, just pick a random one since we don't know other players yet
            return spawnPoints[Math.floor(Math.random() * spawnPoints.length)].position;
        }
        return [0, 5, 0];
    });
    
    const [isInvulnerable, setIsInvulnerable] = useState(true); // Start with invulnerability
    const [isDead, setIsDead] = useState(false);
    
    // Health logic
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        
        // Initialize health only if not set
        if (myPlayer().getState("health") === undefined) {
             myPlayer().setState("health", PLAYER_START_HEALTH);
        }
        
        // Clear spawn invulnerability after timeout
        const invulnTimer = setTimeout(() => setIsInvulnerable(false), SPAWN_INVULNERABILITY_TIME * 1000);

        const handleDamage = async (data: DamagePayload) => {
            if (!mounted.current) return;
            if (data.victimId === myPlayer().id) {
                // Ignore damage if invulnerable
                if (isInvulnerable) {
                    console.log("[Damage] Blocked - spawn invulnerability");
                    return;
                }
                
                const currentHealth = myPlayer().getState("health") ?? PLAYER_START_HEALTH;
                const newHealth = currentHealth - data.amount;
                console.log(`[Damage] Current: ${currentHealth}, Dmg: ${data.amount}, New: ${newHealth}`);
                myPlayer().setState("health", newHealth);
                
                // Check for death
                if (newHealth <= 0) {
                    setIsDead(true);
                }
                
                // Store attacker position for directional damage indicator
                myPlayer().setState("lastDamage", {
                    attackerPos: data.attackerPos,
                    timestamp: Date.now()
                });
            }
        };

        RPC.register("damage", handleDamage);
        
        return () => {
             mounted.current = false;
             clearTimeout(invulnTimer);
        };
    }, [isInvulnerable]);

    const direction = new THREE.Vector3();
    // const frontVector = new THREE.Vector3();
    // const sideVector = new THREE.Vector3();

    useFrame((state) => {
        if (!rigidBodyRef.current) return;

        // Disable controls if dead
        if (isDead) {
            // Keep camera at death position
            const translation = rigidBodyRef.current.translation();
            state.camera.position.set(translation.x, translation.y + PLAYER_CAMERA_HEIGHT, translation.z);
            return;
        }

        const { forward, backward, left, right, jump } = getKeys();
        
        const velocity = rigidBodyRef.current.linvel();

        // Camera follow player
        const translation = rigidBodyRef.current.translation();
        state.camera.position.set(translation.x, translation.y + PLAYER_CAMERA_HEIGHT, translation.z);

        // Sync position to network
        myPlayer().setState("pos", translation);
        
        // Calculate horizontal rotation from camera direction using atan2
        // This avoids Euler angle wrapping issues that cause snap-back at 180°
        const camDirection = new THREE.Vector3();
        state.camera.getWorldDirection(camDirection);
        const horizontalAngle = Math.atan2(camDirection.x, camDirection.z) + Math.PI;
        myPlayer().setState("rot", horizontalAngle); // Sync Y rotation for looking direction

        // Robust FPS Movement
        // Get camera direction, project to XZ plane for "forward"
        const camDir = new THREE.Vector3();
        state.camera.getWorldDirection(camDir);
        camDir.y = 0;
        camDir.normalize();

        // Get "right" direction
        const camRight = new THREE.Vector3();
        camRight.crossVectors(state.camera.up, camDir).normalize(); // Note: order matters for Left/Right usually, but we can just invert input if needed. 
        // Actually, cross(Up, Forward) = Right? or Left?
        // standard: Forward x Up = Right? No. 
        // Right Handle Rule: x=Thumb(Right), y=Index(Up), z=Middle(Back/Forward?)
        // Let's rely on Three.js standard: crossVectors(camDir, vectorUp) gives right? 
        // Actually simpler:
        // sideVector is (left - right). 
        // We want direction = (forwardInput * camDir) + (sideInput * camRight).
        
        // Let's re-calculate:
        direction.set(0, 0, 0);
        direction.addScaledVector(camDir, Number(forward) - Number(backward)); // Forward is positive
        direction.addScaledVector(camRight, Number(left) - Number(right)); // Left/Right? 
        
        // Wait, normally cross(Up, Forward) = Right. 
        // Let's use simpler logic: 
        // Forward vector = (sin(theta), 0, cos(theta)) 
        // But getting world direction is easiest.
        
        // Let's try this clean implementation:
        const forwardDir = new THREE.Vector3();
        state.camera.getWorldDirection(forwardDir);
        forwardDir.y = 0;
        forwardDir.normalize();
        
        const rightDir = new THREE.Vector3();
        rightDir.crossVectors(forwardDir, state.camera.up).normalize();

        direction.set(0, 0, 0);
        
        // Note: In ThreeJS, camera looks down -Z? 
        // usually getWorldDirection gives the direction the camera looks.
        
        // Move Forward/Backward
        if (forward) direction.add(forwardDir);
        if (backward) direction.sub(forwardDir);
        
        // Move Left/Right
        if (right) direction.add(rightDir);
        if (left) direction.sub(rightDir);
        
        // Check for speed boost
        let speedMultiplier = 1;
        const speedBoost = myPlayer().getState("speedBoost");
        if (speedBoost && speedBoost.active) {
            // Check if boost is still active
            if (Date.now() < speedBoost.endTime) {
                speedMultiplier = speedBoost.multiplier;
            } else {
                // Boost expired, clear it
                myPlayer().setState("speedBoost", { active: false, multiplier: 1, endTime: 0 });
            }
        }
        
        direction.normalize().multiplyScalar(PLAYER_SPEED * speedMultiplier);

        rigidBodyRef.current.setLinvel({ x: direction.x, y: velocity.y, z: direction.z }, true);

        // Jumping
        if (jump && Math.abs(velocity.y) < 0.1) {
             rigidBodyRef.current.setLinvel({ x: velocity.x, y: PLAYER_JUMP_FORCE, z: velocity.z }, true);
        }
    });

    return (
        <>
            <RigidBody 
                ref={rigidBodyRef} 
                colliders={false} 
                mass={1} 
                type="dynamic" 
                position={spawnPosition}
                enabledRotations={[false, false, false]}
                userData={{ isPlayer: true }}
            >
                <CapsuleCollider args={[0.75, 0.5]} />
            </RigidBody>
            
            {/* Weapon is attached to the camera, so we render it here but logic might separate if complex */}
            <mesh position={[0, 0, 0]}> {/* Just a placeholder, Weapon handles its own position relative to cam by using createPortal or just simple transforms in useFrame if needed. Actually simpler: Weapon is child of Camera? No, R3F structure. 
                We can just attach weapon to camera in a different way or update its position to match camera. 
                Let's stick to simple: Weapon component that updates its own position to match camera + offset.
            */}
                <Weapon /> 
            </mesh>

            {/* <PointerLockControls /> Moved to Scene/Handler */}
        </>
    );
};

