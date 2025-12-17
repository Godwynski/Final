
// import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { COLOR_ROBOT_BODY, COLOR_ROBOT_HEAD, COLOR_ROBOT_EYE, COLOR_ROBOT_JOINT } from "@/components/game/constants";

export const CharacterModel = () => {
    // 1. Procedural Robot (No download needed!)
    // We create a group of meshes to look like a robot
    
    // Materials
    const materials = useMemo(() => ({
        body: new THREE.MeshStandardMaterial({ color: COLOR_ROBOT_BODY, roughness: 0.3, metalness: 0.8 }),
        head: new THREE.MeshStandardMaterial({ color: COLOR_ROBOT_HEAD, roughness: 0.3, metalness: 0.8 }),
        eye: new THREE.MeshStandardMaterial({ color: COLOR_ROBOT_EYE, emissive: COLOR_ROBOT_EYE, emissiveIntensity: 2 }),
        joint: new THREE.MeshStandardMaterial({ color: COLOR_ROBOT_JOINT })
    }), []);

    return (
        <group dispose={null}>
            {/* HEAD */}
            <mesh position={[0, 1.6, 0]} castShadow material={materials.head}>
                <boxGeometry args={[0.4, 0.4, 0.4]} />
            </mesh>
            {/* EYES */}
            <mesh position={[0.1, 1.65, -0.21]} material={materials.eye}>
                <boxGeometry args={[0.1, 0.05, 0.1]} />
            </mesh>
            <mesh position={[-0.1, 1.65, -0.21]} material={materials.eye}>
                 <boxGeometry args={[0.1, 0.05, 0.1]} />
            </mesh>
            
            {/* JETPACK (To see back) */}
            <mesh position={[0, 1, 0.25]} castShadow material={materials.joint}>
                <boxGeometry args={[0.3, 0.5, 0.15]} />
            </mesh>

            {/* BODY */}
            <mesh position={[0, 1, 0]} castShadow material={materials.body}>
                <boxGeometry args={[0.5, 0.7, 0.3]} />
            </mesh>

            {/* ARMS */}
            <group position={[0.35, 1.2, 0]}>
                 <mesh position={[0, -0.3, 0]} castShadow material={materials.body}>
                    <boxGeometry args={[0.15, 0.7, 0.15]} />
                 </mesh>
            </group>
            <group position={[-0.35, 1.2, 0]}>
                 <mesh position={[0, -0.3, 0]} castShadow material={materials.body}>
                    <boxGeometry args={[0.15, 0.7, 0.15]} />
                 </mesh>
            </group>

             {/* LEGS */}
             <group position={[0.15, 0.65, 0]}>
                 <mesh position={[0, -0.35, 0]} castShadow material={materials.body}>
                    <boxGeometry args={[0.18, 0.7, 0.18]} />
                 </mesh>
            </group>
            <group position={[-0.15, 0.65, 0]}>
                 <mesh position={[0, -0.35, 0]} castShadow material={materials.body}>
                    <boxGeometry args={[0.18, 0.7, 0.18]} />
                 </mesh>
            </group>
        </group>
    );
};
