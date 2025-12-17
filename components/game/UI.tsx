"use client";

import { usePlayersList, myPlayer } from "playroomkit";
import { useEffect, useState, useCallback, useRef } from "react";
import { 
    PLAYER_START_HEALTH, 
    LOW_HEALTH_THRESHOLD, 
    DAMAGE_FLASH_DURATION, 
    DAMAGE_CHECK_INTERVAL,
    HITMARKER_DURATION,
    HITMARKER_SIZE,
    HITMARKER_COLOR,
    HITMARKER_KILL_COLOR,
    KILL_CONFIRMATION_DURATION,
    COOLDOWN_BAR_WIDTH,
    COOLDOWN_BAR_HEIGHT,
    COOLDOWN_BAR_COLOR,
    COOLDOWN_BAR_BG_COLOR,
    RESPAWN_TIMER,
    WeaponType
} from "@/components/game/constants";
import { useCombatStore } from "@/components/game/combatStore";
import { useInventoryStore } from "@/components/game/inventoryStore";
import { KillFeed } from "@/components/game/KillFeed";
import { WeaponInventoryUI } from "@/components/game/WeaponInventoryUI";

// Damage direction types
type DamageDirection = "front" | "back" | "left" | "right" | null;

interface LastDamageInfo {
    attackerPos: { x: number; y: number; z: number };
    timestamp: number;
}

// Directional damage indicator component (defined outside UI to avoid recreating on each render)
const DirectionalIndicator = ({ direction }: { direction: DamageDirection }) => {
  if (!direction) return null;
  
  const positions: Record<string, string> = {
    front: "top-1/4 left-1/2 -translate-x-1/2 rotate-0",
    back: "bottom-1/4 left-1/2 -translate-x-1/2 rotate-180",
    left: "top-1/2 left-8 -translate-y-1/2 -rotate-90",
    right: "top-1/2 right-8 -translate-y-1/2 rotate-90",
  };
  
  return (
    <div className={`absolute ${positions[direction]} pointer-events-none animate-pulse`}>
      {/* Arrow pointing inward showing damage source direction */}
      <svg 
        width="60" 
        height="60" 
        viewBox="0 0 24 24" 
        fill="none" 
        className="drop-shadow-lg"
      >
        <path 
          d="M12 4L4 12H9V20H15V12H20L12 4Z" 
          fill="rgba(220, 38, 38, 0.9)"
          stroke="rgba(255, 255, 255, 0.5)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
};

export const UI = () => {
  const players = usePlayersList(true); // Subscribe to state changes
  // We can derive health directly since usePlayersList triggers re-renders on state changes
  const me = myPlayer();
  const health = me?.getState("health") ?? PLAYER_START_HEALTH;
  const dead = health <= 0;
  
  const [locked, setLocked] = useState(false);
  const [showDamageFlash, setShowDamageFlash] = useState(false);
  const [damageDirection, setDamageDirection] = useState<DamageDirection>(null);
  const [lastDamageTimestamp, setLastDamageTimestamp] = useState(0);
  
  // Combat feedback from store
  const { showHitMarker, isKill, showKillConfirm, cooldownProgress, clearHitMarker, clearKillConfirm } = useCombatStore();
  
  // ADS state and current weapon from inventory
  const { isADS, currentWeapon } = useInventoryStore();
  
  // Speed boost state
  const [speedBoostTimeLeft, setSpeedBoostTimeLeft] = useState(0);
  
  // Check for speed boost and calculate time remaining
  useEffect(() => {
    const checkSpeedBoost = () => {
      const speedBoost = me?.getState("speedBoost");
      if (speedBoost && speedBoost.active && Date.now() < speedBoost.endTime) {
        const timeLeft = Math.ceil((speedBoost.endTime - Date.now()) / 1000);
        setSpeedBoostTimeLeft(timeLeft);
      } else {
        setSpeedBoostTimeLeft(0);
      }
    };
    
    const interval = setInterval(checkSpeedBoost, 100);
    return () => clearInterval(interval);
  }, [me]);


  // Calculate damage direction from attacker position
  const calculateDamageDirection = useCallback((attackerPos: { x: number; y: number; z: number }): DamageDirection => {
    const myPos = me?.getState("pos");
    const myRot = me?.getState("rot") ?? 0;
    
    if (!myPos || !attackerPos) return null;
    
    // Calculate angle from player to attacker
    const dx = attackerPos.x - myPos.x;
    const dz = attackerPos.z - myPos.z;
    const angleToAttacker = Math.atan2(dx, dz);
    
    // Calculate relative angle (where attacker is relative to where player is facing)
    // myRot already has +Math.PI offset, so we account for that
    let relativeAngle = angleToAttacker - (myRot - Math.PI);
    
    // Normalize to -PI to PI
    while (relativeAngle > Math.PI) relativeAngle -= 2 * Math.PI;
    while (relativeAngle < -Math.PI) relativeAngle += 2 * Math.PI;
    
    // Determine direction based on relative angle
    // Front: -45° to 45° (player is facing the attacker)
    // Right: 45° to 135°
    // Back: 135° to -135° (or 135° to 180° and -180° to -135°)
    // Left: -135° to -45°
    
    if (relativeAngle >= -Math.PI/4 && relativeAngle < Math.PI/4) {
      return "front";
    } else if (relativeAngle >= Math.PI/4 && relativeAngle < 3*Math.PI/4) {
      return "right";
    } else if (relativeAngle >= -3*Math.PI/4 && relativeAngle < -Math.PI/4) {
      return "left";
    } else {
      return "back";
    }
  }, [me]);

  // Check for new damage
  useEffect(() => {
    const checkDamage = () => {
      const lastDamage: LastDamageInfo | undefined = me?.getState("lastDamage");
      if (lastDamage && lastDamage.timestamp > lastDamageTimestamp) {
        setLastDamageTimestamp(lastDamage.timestamp);
        setShowDamageFlash(true);
        
        // Calculate and set damage direction
        const direction = calculateDamageDirection(lastDamage.attackerPos);
        setDamageDirection(direction);
        
        // Clear flash after animation
        setTimeout(() => {
          setShowDamageFlash(false);
          setDamageDirection(null);
        }, DAMAGE_FLASH_DURATION);
      }
    };
    
    const interval = setInterval(checkDamage, DAMAGE_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [me, lastDamageTimestamp, calculateDamageDirection]);

  // Handle hit marker timing and kill confirmation
  useEffect(() => {
    if (showHitMarker) {
      // Clear hit marker after duration
      const hitTimer = setTimeout(() => {
        clearHitMarker();
      }, HITMARKER_DURATION);
      
      return () => clearTimeout(hitTimer);
    }
  }, [showHitMarker, clearHitMarker]);
  
  // Handle kill confirmation timing (separate effect to avoid the setState issue)
  useEffect(() => {
    if (showKillConfirm) {
      const killTimer = setTimeout(() => {
        clearKillConfirm();
      }, KILL_CONFIRMATION_DURATION);
      
      return () => clearTimeout(killTimer);
    }
  }, [showKillConfirm, clearKillConfirm]);

  // Respawn timer
  const [respawnCountdown, setRespawnCountdown] = useState<number | null>(null);
  
  // Track previous dead state to detect transitions
  const prevDeadRef = useRef(dead);

  useEffect(() => {
    const handleLockChange = () => {
        console.log("PointerLockChange:", document.pointerLockElement);
        if (document.pointerLockElement) {
            setLocked(true);
        } else {
            setLocked(false);
        }
    };
    
    document.addEventListener("pointerlockchange", handleLockChange);
    return () => document.removeEventListener("pointerlockchange", handleLockChange);
  }, []);
  
  // Handle respawn countdown - using setTimeout to avoid synchronous setState
  useEffect(() => {
    // Schedule state updates asynchronously to avoid lint error
    const scheduleStateUpdate = () => {
      // Detect transition from alive to dead
      if (dead && !prevDeadRef.current) {
        setTimeout(() => setRespawnCountdown(RESPAWN_TIMER), 0);
      }
      // Detect transition from dead to alive
      else if (!dead && prevDeadRef.current) {
        setTimeout(() => setRespawnCountdown(null), 0);
      }
      
      // Update ref for next render
      prevDeadRef.current = dead;
    };
    
    scheduleStateUpdate();
    
    // Countdown timer
    if (!dead || respawnCountdown === null || respawnCountdown <= 0) return;
    
    const timer = setTimeout(() => {
      setRespawnCountdown(respawnCountdown - 1);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [dead, respawnCountdown]);
  
  // Auto-respawn when countdown reaches 0
  useEffect(() => {
    if (respawnCountdown === 0) {
      location.reload();
    }
  }, [respawnCountdown]);
  
  const handleStart = () => {
      const canvas = document.querySelector("canvas");
      console.log("Requesting lock on:", canvas);
      if (canvas) canvas.requestPointerLock();
  };

  // Death screen with respawn timer - no longer blocks view
  if (dead) {
      return (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* Semi-transparent overlay */}
          <div className="absolute inset-0 bg-black/40 z-40" />
          
          {/* Death info */}
          <div className="relative z-50 flex flex-col items-center">
            <div className="text-red-500 text-6xl font-bold mb-4 drop-shadow-lg" style={{ textShadow: '0 0 20px rgba(239, 68, 68, 0.8)' }}>
              YOU DIED
            </div>
            <div className="text-white text-3xl font-semibold mb-2">
              Respawning in {respawnCountdown ?? RESPAWN_TIMER}...
            </div>
            <div className="text-gray-300 text-lg">
              Spectating
            </div>
          </div>
          
          {/* Manual respawn button */}
          <button 
            className="absolute bottom-20 px-8 py-4 bg-red-600 text-white font-bold text-xl rounded-lg hover:bg-red-700 transition-colors pointer-events-auto z-50"
            onClick={() => location.reload()}
          >
            Respawn Now
          </button>
        </div>
      )
  }

  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {/* Kill Feed */}
        <KillFeed />
        
        {/* Damage Flash Vignette */}
        {showDamageFlash && (
          <div 
            className="absolute inset-0 pointer-events-none z-30 animate-pulse"
            style={{
              background: `radial-gradient(ellipse at center, transparent 30%, rgba(220, 38, 38, 0.6) 100%)`,
              animation: "damageFlash 0.5s ease-out"
            }}
          />
        )}
        
        {/* Low Health Warning Vignette */}
        {health <= LOW_HEALTH_THRESHOLD && health > 0 && (
          <div 
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              background: `radial-gradient(ellipse at center, transparent 40%, rgba(220, 38, 38, ${0.3 + (LOW_HEALTH_THRESHOLD - health) * 0.015}) 100%)`,
              animation: "pulse 1.5s ease-in-out infinite"
            }}
          />
        )}
        
        {/* Directional Damage Indicator */}
        {damageDirection && <DirectionalIndicator direction={damageDirection} />}
        
        {/* Sniper Scope Overlay - Only when using sniper + ADS */}
        {isADS && currentWeapon === WeaponType.SNIPER && (
          <div className="absolute inset-0 pointer-events-none z-40">
            {/* Black overlay with circular cutout */}
            <svg width="100%" height="100%" className="absolute inset-0">
              <defs>
                <mask id="scopeMask">
                  <rect width="100%" height="100%" fill="white" />
                  <circle cx="50%" cy="50%" r="200" fill="black" />
                </mask>
              </defs>
              <rect width="100%" height="100%" fill="rgba(0, 0, 0, 0.9)" mask="url(#scopeMask)" />
            </svg>
            
            {/* Scope circle outline */}
            <svg width="100%" height="100%" className="absolute inset-0">
              <circle 
                cx="50%" 
                cy="50%" 
                r="200" 
                fill="none" 
                stroke="rgba(255, 255, 255, 0.3)" 
                strokeWidth="2"
              />
            </svg>
            
            {/* Crosshair lines in scope */}
            <div className="absolute inset-0 flex items-center justify-center">
              <svg width="400" height="400" viewBox="0 0 400 400">
                {/* Horizontal line */}
                <line x1="0" y1="200" x2="180" y2="200" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="1" />
                <line x1="220" y1="200" x2="400" y2="200" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="1" />
                {/* Vertical line */}
                <line x1="200" y1="0" x2="200" y2="180" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="1" />
                <line x1="200" y1="220" x2="200" y2="400" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="1" />
                {/* Center dot */}
                <circle cx="200" cy="200" r="2" fill="rgba(255, 255, 255, 0.7)" />
              </svg>
            </div>
          </div>
        )}
        
        {/* Crosshair with Hit Marker - Always Visible */}
        <div className="relative flex items-center justify-center">
          {/* Base crosshair */}
          <div className="w-2 h-2 bg-white rounded-full mix-blend-difference" />
          
          {/* Hit marker - X shape that appears on hit */}
          {showHitMarker && (
            <div 
              className="absolute pointer-events-none"
              style={{ animation: `hitMarkerPop ${HITMARKER_DURATION}ms ease-out forwards` }}
            >
              <svg 
                width={HITMARKER_SIZE} 
                height={HITMARKER_SIZE} 
                viewBox="0 0 24 24" 
                fill="none"
                style={{ filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.8))' }}
              >
                <path 
                  d="M4 4L10 10M20 4L14 10M4 20L10 14M20 20L14 14" 
                  stroke={isKill ? HITMARKER_KILL_COLOR : HITMARKER_COLOR}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          )}
          
          {/* Weapon Cooldown Bar */}
          {cooldownProgress > 0 && (
            <div 
              className="absolute pointer-events-none"
              style={{ 
                top: '20px',
                width: COOLDOWN_BAR_WIDTH,
                height: COOLDOWN_BAR_HEIGHT,
                backgroundColor: COOLDOWN_BAR_BG_COLOR,
                borderRadius: '2px',
                overflow: 'hidden'
              }}
            >
              <div 
                style={{ 
                  width: `${(1 - cooldownProgress) * 100}%`,
                  height: '100%',
                  backgroundColor: COOLDOWN_BAR_COLOR,
                  transition: 'width 0.05s linear'
                }} 
              />
            </div>
          )}
        </div>
        
        {/* Kill Confirmation */}
        {showKillConfirm && (
          <div 
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ animation: `killConfirmFade ${KILL_CONFIRMATION_DURATION}ms ease-out forwards` }}
          >
            <div className="text-red-500 font-bold text-2xl drop-shadow-lg" style={{ textShadow: '0 0 10px rgba(239, 68, 68, 0.8)' }}>
              ✕ ELIMINATED
            </div>
          </div>
        )}
        
        {/* Health / Ammo */}
        <div className="absolute bottom-4 left-4 text-white text-2xl font-bold bg-black/30 p-4 rounded-xl backdrop-blur-sm">
            <span style={{ color: health <= LOW_HEALTH_THRESHOLD ? '#ef4444' : health <= 60 ? '#f59e0b' : '#22c55e' }}>
              Health: {health}
            </span>
        </div>
        
        {/* Speed Boost Indicator */}
        {speedBoostTimeLeft > 0 && (
          <div className="absolute bottom-20 left-4 text-white text-xl font-bold bg-gradient-to-r from-orange-500/40 to-yellow-500/40 p-3 rounded-xl backdrop-blur-sm border-2 border-orange-400/60 animate-pulse"
            style={{ boxShadow: '0 0 20px rgba(251, 146, 60, 0.5)' }}
          >
            <div className="flex items-center gap-2">
              <span className="text-2xl">⚡</span>
              <div>
                <div className="text-orange-200 text-sm">SPEED BOOST</div>
                <div className="text-yellow-300">{speedBoostTimeLeft}s</div>
              </div>
            </div>
          </div>
        )}
        
        {/* Weapon Inventory */}
        <WeaponInventoryUI />

        {/* Player List */}
        <div className="absolute top-4 right-4 text-white bg-black/30 p-2 rounded">
            Players: {players.length}
        </div>
        
        {/* Click to Start Overlay (Invisible click layer + Small Notification) */}
        {!locked && !dead && (
            <div className="absolute inset-0 z-40 flex items-start justify-center pt-24 cursor-pointer" onClick={handleStart}>
                <div className="bg-black/60 text-white px-6 py-2 rounded-full backdrop-blur-md animate-pulse pointer-events-none select-none">
                    <span className="font-semibold">Game Paused</span> - Click anywhere to resume
                </div>
            </div>
        )}
        
        {/* CSS Animations */}
        <style jsx>{`
          @keyframes damageFlash {
            0% { opacity: 1; }
            100% { opacity: 0; }
          }
          @keyframes hitMarkerPop {
            0% { transform: scale(1.5); opacity: 1; }
            100% { transform: scale(1); opacity: 0; }
          }
          @keyframes killConfirmFade {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            20% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
            30% { transform: translate(-50%, -50%) scale(1); }
            80% { opacity: 1; }
            100% { opacity: 0; transform: translate(-50%, -60%); }
          }
        `}</style>
    </div>
  );
};

