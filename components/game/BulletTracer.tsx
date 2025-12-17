"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface BulletTracerProps {
    start: THREE.Vector3;
    end: THREE.Vector3;
    onComplete: () => void;
}

export const BulletTracer = ({ start, end, onComplete }: BulletTracerProps) => {
    const ref = useRef<THREE.Mesh>(null);
    const creationTime = useRef<number | null>(null);
    const LIFETIME = 0.1; // seconds (use seconds for Three clock)

    // Create a cylinder geometry that stretches from start to end
    const { position, rotation, length } = useMemo(() => {
        const direction = new THREE.Vector3().subVectors(end, start);
        const len = direction.length();
        
        // Midpoint
        const pos = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        
        // Rotation (align Y axis with direction)
        const defaultUp = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(defaultUp, direction.normalize());
        const euler = new THREE.Euler().setFromQuaternion(quaternion);

        return { position: pos, rotation: euler, length: len };
    }, [start, end]);

    useFrame((state) => {
        if (creationTime.current === null) {
            creationTime.current = state.clock.elapsedTime;
        }

        const age = state.clock.elapsedTime - creationTime.current;

        if (age > LIFETIME) {
            onComplete();
        } else {
            // Fade out
            if (ref.current) {
               // Safely handle material opacity
               const material = ref.current.material;
               if (material && !Array.isArray(material) && 'opacity' in material) {
                   material.opacity = 1 - (age / LIFETIME);
               }
            }
        }
    });

    return (
        <mesh 
            ref={ref} 
            position={position} 
            rotation={rotation}
        >
            <cylinderGeometry args={[0.02, 0.02, length, 6]} />
            <meshBasicMaterial 
                color="#ffffaa" 
                transparent 
                opacity={0.8} 
                depthTest={true} // Tracers should be visible
                toneMapped={false} // Make it glow properly
            />
        </mesh>
    );
};
