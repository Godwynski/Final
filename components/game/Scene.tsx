import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { 
  Sky, 
  KeyboardControls, 
  Environment, 
  // ContactShadows, 
  // SoftShadows,
  Loader,
  PerformanceMonitor
} from "@react-three/drei";
// import { EffectComposer, Bloom, ToneMapping } from "@react-three/postprocessing";
import { Suspense, useMemo, useState, useEffect } from "react";
import { Player } from "@/components/game/Player";
import { Level } from "@/components/game/Level";
import { UI } from "@/components/game/UI";
import { NetworkPlayer } from "@/components/game/NetworkPlayer";
import { onPlayerJoin, myPlayer, PlayerState } from "playroomkit";
import { PointerLockHandler } from "@/components/game/PointerLockHandler";

export const Scene = () => {
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [dpr, setDpr] = useState(1.5); // Dynamic Pixel Ratio for performance

  // Multiplayer Logic
  useEffect(() => {
    onPlayerJoin((state) => {
      const newPlayer = state;
      setPlayers((curr) => {
        if (curr.find(p => p.id === newPlayer.id)) return curr;
        return [...curr, newPlayer];
      });
      
      state.onQuit(() => {
        setPlayers((curr) => curr.filter((p) => p.id !== state.id));
      });
    });
  }, []);

  // Controls
  const map = useMemo(()=>[
    { name: "forward", keys: ["ArrowUp", "w", "W"] },
    { name: "backward", keys: ["ArrowDown", "s", "S"] },
    { name: "left", keys: ["ArrowLeft", "a", "A"] },
    { name: "right", keys: ["ArrowRight", "d", "D"] },
    { name: "jump", keys: ["Space"] },
    { name: "run", keys: ["Shift"] },
  ], []);

  return (
    <>
      <KeyboardControls map={map}>
        <Canvas 
          shadows 
          dpr={dpr} // Handle high-res screens
          camera={{ fov: 75, position: [0, 5, 10] }} // Default cam position
          className="w-full h-full"
        >
          {/* Performance: Lower resolution on heavy load */}
          <PerformanceMonitor onIncline={() => setDpr(2)} onDecline={() => setDpr(1)} />

          <Suspense fallback={null}>
            {/* --- LIGHTING & ATMOSPHERE --- */}
            {/* Environment provides realistic reflections on players/objects */}
            <Environment preset="sunset" blur={0.5} background={false} />
            <Sky sunPosition={[100, 20, 100]} turbidity={0.5} rayleigh={0.5} />
            
            <ambientLight intensity={0.3} />
            <directionalLight 
                position={[10, 20, 10]} 
                intensity={1.5} 
                castShadow 
                shadow-mapSize={[2048, 2048]} // Sharper shadows
                shadow-bias={-0.0001} // Fix shadow acne
            />
            {/* Soft shadows make the game look less like 'geometry' */}
            {/* <SoftShadows size={10} samples={10} focus={0} /> */}

            {/* --- PHYSICS WORLD --- */}
            <Physics gravity={[0, -30, 0]}>
                {/* To see hitboxes, add the 'debug' prop to the <Physics> component above */}
                <PointerLockHandler />
                
                <Player />
                
                {players.map((p) => (
                    p.id !== myPlayer()?.id && <NetworkPlayer key={p.id} player={p} />
                ))}

                <Level />
            </Physics>

            {/* --- POST PROCESSING (The 'Juice') --- */}
            {/* <EffectComposer disableNormalPass>
                <Bloom luminanceThreshold={1} mipmapBlur intensity={0.5} radius={0.5} />
                <ToneMapping />
            </EffectComposer> */}
            
          </Suspense>
        </Canvas>
        
        {/* Helper UI */}
        <Loader /> 
        <UI />
      </KeyboardControls>
    </>
  );
};