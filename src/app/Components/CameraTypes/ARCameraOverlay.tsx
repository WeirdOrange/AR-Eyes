import type { OverlapStatus } from "./ARCameraManager";

interface ARGuidanceProps {
    status: OverlapStatus;
    angleDelta: number;
    captureCount: number;
    onCapture: (file: File) => void;
}

export const ARGuidanceHUD = ({status, angleDelta, captureCount, onCapture}: ARGuidanceProps) => {
    const getBadgeStyle = () => {
        switch (status) {
            case "OPTIMAL":
                return { bg: "bg-emerald-500/80 border-emerald-400", text: "Optimal Overlap (60-70%)", button: "border-emerald-500" };
            case "TOO_CLOSE":
                return { bg: "bg-amber-500/80 border-amber-400", text: "Move further around object", button: "border-amber-500" };
            case "TOO_FAR":
                return { bg: "bg-red-500/80 border-red-400", text: "Gap too wide (<50% overlap)", button: "border-red-500" };
            default:
                return { bg: "bg-blue-500/80 border-blue-400", text: "Take 1st photo to set anchor", button: "border-blue-500" };
        }
    }

    const config = getBadgeStyle();

    return (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between items-center p-6 z-50">
            {/* Top Status Banner */}
            <div className={`backdrop-blur-md px-4 py-2 rounded-full border text-white text-xs font-semibold shadow-lg transition-all ${config.bg}`}>
                <span>{config.text}</span>
                {status !== "FIRST_SHOT" && <span className="ml-2 font-mono">({angleDelta.toFixed(0)}°)</span>}
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-col items-center gap-3">
                <span className="text-white text-xs bg-black/50 px-3 py-1 rounded-full">
                    {captureCount} Photos Taken
                </span>

                {/* Shutter Button */}
                <button
                    onClick={onCapture}
                    className={`pointer-events-auto w-16 h-16 bg-white rounded-full border-4 shadow-xl active:scale-95 transition-transform ${config.button}`}
                />
            </div>
        </div>
    )
}