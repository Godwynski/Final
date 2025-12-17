import { isHost } from "playroomkit";

interface LandingPageProps {
    onPlay: () => void;
}

export const LandingPage = ({ onPlay }: LandingPageProps) => {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="text-center">
                <h1 className="mb-4 text-8xl font-bold tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]">
                    LIGHT
                </h1>
                <p className="mb-8 text-xl text-gray-300 tracking-widest uppercase">
                    High Octane Shooter
                </p>
                
                <button 
                    onClick={onPlay}
                    className="group relative px-12 py-4 bg-white text-black font-bold text-xl uppercase tracking-wider transition-all hover:scale-105 hover:bg-yellow-400 focus:outline-none"
                    style={{ clipPath: "polygon(10% 0, 100% 0, 100% 70%, 90% 100%, 0 100%, 0 30%)" }}
                >
                    <span className="relative z-10">Deploy</span>
                    <div className="absolute inset-0 bg-yellow-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left -z-0 duration-300" />
                </button>
                
                <div className="mt-8 text-xs text-gray-500 font-mono">
                    {isHost() ? "HOSTING SESSION" : "CONNECTED TO LOBBY"}
                </div>
            </div>
            
            {/* Version / Info footer */}
            <div className="absolute bottom-4 right-6 text-right">
                 <div className="text-xs text-gray-600 font-mono">BUILD 0.9.0</div>
            </div>
        </div>
    );
};
