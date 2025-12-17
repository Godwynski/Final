import { PointerLockControls } from "@react-three/drei";
import { useEffect, useRef } from "react";
import { useInventoryStore } from "./inventoryStore";
import { PointerLockControls as PointerLockControlsImpl } from "three-stdlib";

export const PointerLockHandler = () => {
    const controlsRef = useRef<PointerLockControlsImpl>(null);
    const { isADS } = useInventoryStore();
    
    // Adjust mouse sensitivity based on ADS state
    useEffect(() => {
        if (controlsRef.current) {
            // Reduce sensitivity by 50% when ADS for more precise aiming
            const sensitivity = isADS ? 0.5 : 1.0;
            
            // PointerLockControls uses pointerSpeed property
            if (controlsRef.current.pointerSpeed !== undefined) {
                controlsRef.current.pointerSpeed = sensitivity;
            }
        }
    }, [isADS]);
    
    return <PointerLockControls ref={controlsRef} makeDefault pointerSpeed={1.0} />;
};
