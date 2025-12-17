"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RPC, getState as getPlayroomState } from "playroomkit";
import {
    WeaponType,
    WEAPON_SWAY_X_AMPLITUDE,
    WEAPON_SWAY_Y_AMPLITUDE,
    WEAPON_SWAY_X_SPEED,
    WEAPON_SWAY_Y_SPEED,
    WEAPON_OFFSET_X,
    WEAPON_OFFSET_Y,
    WEAPON_OFFSET_Z,
    PLAYER_START_HEALTH,
    DEFAULT_FOV,
    COLOR_WEAPON
} from "@/components/game/constants";
import { useCombatStore } from "@/components/game/combatStore";
import { useInventoryStore } from "@/components/game/inventoryStore";
import { WEAPON_CONFIGS } from "@/components/game/weaponTypes";
import { BulletTracer } from "@/components/game/BulletTracer";

export const Weapon = () => {
    const groupRef = useRef<THREE.Group>(null);
    const muzzleRef = useRef<THREE.Mesh>(null);
    const { camera, scene } = useThree();

    // Inventory and weapon state
    const {
        currentWeapon,
        isADS,
        switchWeapon,
        setADS,
        availableWeapons,
        shoot: shootFromStore,
        startReload,
        finishReload,
        updateReloadProgress,
        isReloading,
        setCooldown
    } = useInventoryStore();
    const weaponStats = WEAPON_CONFIGS[currentWeapon];

    // Recoil state (visual only)
    const [recoil, setRecoil] = useState({ x: 0, y: 0 });

    // Tracer state
    const [tracers, setTracers] = useState<Array<{ id: number; start: THREE.Vector3; end: THREE.Vector3 }>>([]);
    const tracerIdRef = useRef(0);

    const addTracer = useCallback((start: THREE.Vector3, end: THREE.Vector3) => {
        const id = tracerIdRef.current++;
        setTracers(prev => [...prev, { id, start, end }]);
    }, []);

    const removeTracer = (id: number) => {
        setTracers(prev => prev.filter(t => t.id !== id));
    };

    // Combat store for UI feedback
    const { registerHit, setCooldown: setCombatCooldown } = useCombatStore();

    // Cooldown tracking
    const lastShotTime = useRef(0);
    const canShoot = useRef(true);
    
    // Mouse button state for continuous fire
    const isMouseDown = useRef(false);
    
    // Reload timer
    const reloadStartTime = useRef(0);
    
    // Clock time ref for consistent timing
    const clockTimeRef = useRef(0);
    
    // Weapon switching (1, 2, 3 keys)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === '1' && availableWeapons.includes(WeaponType.PISTOL)) {
                switchWeapon(WeaponType.PISTOL);
            } else if (e.key === '2' && availableWeapons.includes(WeaponType.ASSAULT_RIFLE)) {
                switchWeapon(WeaponType.ASSAULT_RIFLE);
            } else if (e.key === '3' && availableWeapons.includes(WeaponType.SNIPER)) {
                switchWeapon(WeaponType.SNIPER);
            }
        };
        
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [switchWeapon, availableWeapons]);
    
    // Reload (R key)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'r' || e.key === 'R') {
                startReload();
            }
        };
        
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [startReload]);
    
    // ADS (right-click)
    useEffect(() => {
        const handleMouseDown = (e: MouseEvent) => {
            if (e.button === 2) { // Right click
                e.preventDefault();
                setADS(true);
            }
        };
        
        const handleMouseUp = (e: MouseEvent) => {
            if (e.button === 2) {
                setADS(false);
            }
        };
        
        const handleContextMenu = (e: Event) => e.preventDefault();
        
        // Attach to window for consistent behavior during pointer lock
        window.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mouseup', handleMouseUp);
        window.addEventListener('contextmenu', handleContextMenu);
        
        return () => {
            window.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('mouseup', handleMouseUp);
            window.removeEventListener('contextmenu', handleContextMenu);
        };
    }, [setADS]);

    // Update camera FOV for ADS using useEffect
    useEffect(() => {
        if (camera instanceof THREE.PerspectiveCamera) {
            const targetFov = isADS ? weaponStats.adsFov : DEFAULT_FOV;
            
            // Animate FOV change
            let animationFrameId: number;
            const animateFov = () => {
                if (camera instanceof THREE.PerspectiveCamera) {
                    const newFov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1);

                    if (Math.abs(newFov - targetFov) > 0.01) {
                        camera.fov = newFov;
                        camera.updateProjectionMatrix();
                        animationFrameId = requestAnimationFrame(animateFov);
                    } else {
                        camera.fov = targetFov;
                        camera.updateProjectionMatrix();
                    }
                }
            };

            animateFov();

            return () => {
                if (animationFrameId) {
                    cancelAnimationFrame(animationFrameId);
                }
            };
        }
    }, [isADS, weaponStats.adsFov, camera]);

    // Track when reload starts
    useEffect(() => {
        if (isReloading) {
            reloadStartTime.current = performance.now() / 1000;
        }
    }, [isReloading]);

    const shoot = useCallback(() => {
        // Check cooldown and ammo
        if (!canShoot.current) return;

        // Try to shoot (will fail if out of ammo or reloading)
        const didShoot = shootFromStore();
        if (!didShoot) return;

        canShoot.current = false;
        // Use clock time from useFrame for consistency
        lastShotTime.current = clockTimeRef.current;
        
        // Apply random recoil
        setRecoil({
            x: (Math.random() - 0.5) * weaponStats.recoilForce,
            y: weaponStats.recoilForce
        });
        
        // Camera Recoil (Pitch up) - DISABLED to fix rotation drift
        // const recoilPitch = weaponStats.recoilForce * 0.5;
        // camera.rotation.x += recoilPitch;

        // Raycast from camera
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(scene.children, true);

        let hitTarget: THREE.Object3D | null = null;
        let hitPoint: THREE.Vector3 | null = null;

        // Find first valid target (not the weapon itself, not the player)
        for (const intersect of intersects) {
            const obj = intersect.object;

            // Skip if it's part of the weapon group
            if (groupRef.current && (obj === groupRef.current || obj.parent === groupRef.current)) {
                continue;
            }

            // Check if it's a target or player
            if (obj.userData.onHit || obj.userData.playerId) {
                hitTarget = obj;
                hitPoint = intersect.point;
                break;
            } else {
                // We hit something else (wall/obstacle) - stop here, shot is blocked
                hitPoint = intersect.point; 
                break;
            }
        }

        // Add bullet tracer visuals
        // Tracer Start: Use Muzzle World Position
        const tracerStart = new THREE.Vector3();
        if (muzzleRef.current) {
            muzzleRef.current.getWorldPosition(tracerStart);
        } else {
            // Fallback to camera pos
            tracerStart.copy(camera.position);
             const direction = new THREE.Vector3();
             camera.getWorldDirection(direction);
             tracerStart.add(direction.multiplyScalar(0.5));
        }
        
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction);
        
        // If no hit, tracer goes far into the distance
        const tracerEnd = hitPoint || tracerStart.clone().add(direction.multiplyScalar(100));
        addTracer(tracerStart, tracerEnd);


        if (hitTarget) {
            if (hitTarget.userData.onHit) {
                 hitTarget.userData.onHit();
                 // Register hit for targets (always a "kill" since they get destroyed)
                 // NOTE: For bots, onHit might not mean kill immediately.
                 // We should check what onHit returns or how we know if it was a kill.
                 // For now, registerHit(true) is mostly for hitmarker.
                 registerHit(true);
            }
            else if (hitTarget.userData.playerId) {
                const victimId = hitTarget.userData.playerId;
                // Include attacker position for directional damage indicator
                const attackerPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
                RPC.call("damage", { victimId, amount: weaponStats.damage, attackerPos }, RPC.Mode.ALL);

                // Check if this will be a kill (client side prediction)
                const players = getPlayroomState("players") || {};
                const victimHealth = players[victimId]?.health ?? PLAYER_START_HEALTH;
                const isKill = victimHealth - weaponStats.damage <= 0;
                registerHit(isKill);
            }
        }
    }, [camera, scene, registerHit, weaponStats, shootFromStore, addTracer]);

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        // Store current clock time for shoot function
        clockTimeRef.current = state.clock.getElapsedTime();

        // Sync weapon position to camera
        groupRef.current.position.copy(camera.position);
        groupRef.current.quaternion.copy(camera.quaternion);

        // Apply recoil offset
        const weaponMesh = groupRef.current.children[0];
        if (weaponMesh) {
            // Recover recoil
            if (Math.abs(recoil.x) > 0.001 || Math.abs(recoil.y) > 0.001) {
                setRecoil(prev => ({
                    x: THREE.MathUtils.lerp(prev.x, 0, weaponStats.recoilRecovery * delta),
                    y: THREE.MathUtils.lerp(prev.y, 0, weaponStats.recoilRecovery * delta)
                }));
            }
            
             // Sway (reduced when ADS or reloading)
            const swayMultiplier = (isADS || isReloading) ? 0.2 : 1;
            const t = state.clock.getElapsedTime();

            // Calculate target position based on ADS state
            // When ADS: center the weapon (X=0, Y slightly lower)
            // When not ADS: offset to the right side
            // Add recoil to target position
            const targetX = (isADS ? 0 : WEAPON_OFFSET_X) + recoil.x;
            const targetY = (isADS ? -0.2 : WEAPON_OFFSET_Y) + recoil.y;

            // Smooth transition to target position
            const currentX = weaponMesh.position.x;
            const currentY = weaponMesh.position.y;
            const lerpSpeed = 8; // Speed of ADS transition

            weaponMesh.position.x = THREE.MathUtils.lerp(
                currentX,
                targetX + Math.sin(t * WEAPON_SWAY_X_SPEED) * WEAPON_SWAY_X_AMPLITUDE * swayMultiplier,
                delta * lerpSpeed
            );
            weaponMesh.position.y = THREE.MathUtils.lerp(
                currentY,
                targetY + Math.sin(t * WEAPON_SWAY_Y_SPEED) * WEAPON_SWAY_Y_AMPLITUDE * swayMultiplier,
                delta * lerpSpeed
            );
            
            weaponMesh.position.z = WEAPON_OFFSET_Z + recoil.y;
        }
        
        // Handle reload progress
        if (isReloading) {
            const currentTime = state.clock.getElapsedTime();
            const elapsed = currentTime - reloadStartTime.current;
            const progress = Math.min(elapsed / weaponStats.reloadTime, 1);
            updateReloadProgress(progress);
            
            if (progress >= 1) {
                finishReload();
            }
        }
        
        // Update cooldown and handle continuous fire
        const currentTime = state.clock.getElapsedTime();
        const timeSinceShot = currentTime - lastShotTime.current;
        if (timeSinceShot >= weaponStats.cooldown) {
            canShoot.current = true;
            setCombatCooldown(0);
            setCooldown(false); // Clear inventory cooldown
            
            // Continuous fire: shoot again if mouse is still down
            if (isMouseDown.current && !isReloading) {
                shoot();
            }
        } else {
            // Update cooldown progress (1 = just shot, 0 = ready)
            setCombatCooldown(1 - (timeSinceShot / weaponStats.cooldown));
            setCooldown(true); // Set inventory cooldown
        }
    });

    // Mouse event handlers for continuous fire
    useEffect(() => {
        const handleMouseDown = (e: MouseEvent) => {
            // ONLY left-click (button 0) triggers shooting
            if (e.button === 0) {
                isMouseDown.current = true;
                shoot(); // Fire first shot immediately
            }
        };
        
        const handleMouseUp = (e: MouseEvent) => {
            if (e.button === 0) {
                isMouseDown.current = false;
            }
        };
        
        window.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [shoot]);
    
    return (
        <group ref={groupRef}>
             {/* Visual Weapon Model */}
             <group position={[WEAPON_OFFSET_X, WEAPON_OFFSET_Y, WEAPON_OFFSET_Z]}>
                {/* Main Body */}
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[0.1, 0.15, 0.4]} />
                    <meshStandardMaterial color={COLOR_WEAPON} />
                </mesh>
                
                {/* Barrel (Muzzle) */}
                <mesh ref={muzzleRef} position={[0, 0.05, -0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
                
                {/* Grip */}
                <mesh position={[0, -0.15, 0.1]} rotation={[0.2, 0, 0]} castShadow receiveShadow>
                    <boxGeometry args={[0.08, 0.2, 0.1]} />
                    <meshStandardMaterial color="#222" />
                </mesh>
                
                {/* Scope (if Sniper) */}
                {weaponStats.type === WeaponType.SNIPER && (
                    <mesh position={[0, 0.12, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.04, 0.05, 0.3, 8]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                )}
                
                {/* Mag (if AR) */}
                {weaponStats.type === WeaponType.ASSAULT_RIFLE && (
                    <mesh position={[0, -0.1, -0.1]}>
                        <boxGeometry args={[0.08, 0.2, 0.15]} />
                        <meshStandardMaterial color="#222" />
                    </mesh>
                )}
            </group>

            {/* Render Bullet Tracers */}
            {tracers.map(t => (
                <BulletTracer 
                    key={t.id} 
                    start={t.start} 
                    end={t.end} 
                    onComplete={() => removeTracer(t.id)} 
                />
            ))}
        </group>
    );
};
