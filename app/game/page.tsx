"use client";

import { Scene } from "@/components/game/Scene";
import { insertCoin } from "playroomkit";
import { useEffect, useState } from "react";

export default function GamePage() {
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    insertCoin({
        skipLobby: false,
    }).then(() => {
        setJoined(true);
    });
  }, []);

  if (!joined) return (
    <div className="w-full h-screen bg-black text-white flex items-center justify-center">
        Loading Multiplayer...
    </div>
  );

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative">
      <Scene />
      
      {/* Instructions Overlay */}
      <div className="absolute top-4 left-4 text-white font-mono text-sm pointer-events-none select-none z-10 bg-black/50 p-2 rounded">
        <p>WASD to Move</p>
        <p>SPACE to Jump</p>
        <p>CLICK to Shoot</p>
        <p>ESC to Unlock Cursor</p>
      </div>
    </div>
  );
}

