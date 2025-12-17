import { useInventoryStore } from "./inventoryStore";
import { WEAPON_CONFIGS } from "./weaponTypes";

export const WeaponInventoryUI = () => {
    const { currentWeapon, availableWeapons, isADS, ammo, isReloading, reloadProgress } = useInventoryStore();
    const weaponStats = WEAPON_CONFIGS[currentWeapon];
    const currentAmmo = ammo[currentWeapon];
    
    // Calculate ammo percentage for color coding
    const ammoPercentage = currentAmmo.currentAmmo / weaponStats.magazineSize;
    const ammoColor = ammoPercentage <= 0.25 ? '#ef4444' : ammoPercentage <= 0.5 ? '#f59e0b' : '#ffffff';
    
    return (
        <div className="absolute bottom-4 right-4 flex flex-col gap-2 pointer-events-none">
            {/* Current Weapon */}
            <div className="bg-black/60 text-white px-4 py-3 rounded-lg backdrop-blur-sm border border-white/10">
                <div className="text-sm text-gray-400 mb-1">Current Weapon</div>
                <div className="text-xl font-bold">{weaponStats.name}</div>
                
                {/* Ammo Display */}
                <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold" style={{ color: ammoColor }}>
                        {currentAmmo.currentAmmo}
                    </span>
                    <span className="text-gray-400">/</span>
                    <span className="text-lg text-gray-300">{weaponStats.magazineSize}</span>
                    <span className="text-sm text-gray-500 ml-2">
                        ({currentAmmo.reserveAmmo} reserve)
                    </span>
                </div>
                
                {/* Reload Progress Bar */}
                {isReloading && (
                    <div className="mt-2">
                        <div className="text-xs text-cyan-400 mb-1 font-semibold">RELOADING...</div>
                        <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div 
                                className="h-full bg-cyan-400 transition-all duration-100"
                                style={{ width: `${reloadProgress * 100}%` }}
                            />
                        </div>
                    </div>
                )}
                
                {/* ADS Indicator */}
                {isADS && !isReloading && <div className="text-xs text-cyan-400 mt-1">🎯 ADS</div>}
                
                {/* Low Ammo Warning */}
                {currentAmmo.currentAmmo === 0 && !isReloading && (
                    <div className="text-xs text-red-500 mt-1 font-bold animate-pulse">
                        OUT OF AMMO - Press R to reload
                    </div>
                )}
            </div>
            
            {/* Weapon Slots */}
            <div className="bg-black/40 px-3 py-2 rounded-lg backdrop-blur-sm border border-white/10">
                <div className="text-xs text-gray-400 mb-1">Weapons</div>
                <div className="flex gap-2">
                    {availableWeapons.map((weapon, index) => {
                        const config = WEAPON_CONFIGS[weapon];
                        const isCurrent = weapon === currentWeapon;
                        return (
                            <div 
                                key={weapon}
                                className={`px-2 py-1 rounded text-xs font-semibold ${
                                    isCurrent 
                                        ? 'bg-white text-black' 
                                        : 'bg-gray-700 text-gray-300'
                                }`}
                            >
                                {index + 1}. {config.name.split(' ')[0]}
                            </div>
                        );
                    })}
                </div>
                <div className="text-xs text-gray-500 mt-1">Press 1-3 to switch | R to reload</div>
            </div>
        </div>
    );
};
