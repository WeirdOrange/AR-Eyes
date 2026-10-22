import type { CameraMode } from "./CameraTypes";

interface PresetStatusProps {
    mode: CameraMode;
    capabilities: any;
}

export const PresetStatus = ({mode, capabilities}: PresetStatusProps) => {
    
    return (
        <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 z-30 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full text-white text-xs flex gap-4 shadow-lg pointer-events-none transition-all">
            
            {mode === 'preset-close' && (
                <>
                    <span className="text-amber-400 font-bold">MACRO OPTIMIZED</span>
                    <span className="border-l border-gray-500 pl-4">Focus: Locked (Close)</span>
                    {capabilities?.torch && <span>Torch: ON</span>}
                    {capabilities?.iso && <span>ISO: Minimized</span>}
                </>
            )}

            {mode === 'preset-far' && (
                <>
                    <span className="text-blue-400 font-bold">LANDSCAPE OPTIMIZED</span>
                    <span className="border-l border-gray-500 pl-4">Focus: Locked (Far)</span>
                    {capabilities?.colorTemperature && <span>WB: Daylight (5500K)</span>}
                </>
            )}
            
        </div>
    )
}