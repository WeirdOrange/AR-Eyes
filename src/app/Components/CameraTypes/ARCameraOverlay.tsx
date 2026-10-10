import { useMemo } from "react";
import type { OverlapStatus } from "./ARCameraManager";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { PhotoIcon } from "@heroicons/react/24/solid";

interface ARGuidanceProps {
    status: OverlapStatus;
    angleDelta: number;
    captureCount: number;
    latestImage?: File;
    onCapture: () => void;
    onExitAR: () => void;
    onOpenPreview: () => void;
}

export const ARGuidanceHUD = ({
    status, angleDelta, captureCount, 
    latestImage, onCapture, onExitAR, onOpenPreview
}: ARGuidanceProps) => {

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

    const thumbUrl = useMemo(() => {
        return latestImage ? URL.createObjectURL(latestImage) : null;
    }, [latestImage]);

    return (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between items-center p-6 z-50">
            {/* Top */}
            <div className="flex justify-between items-start w-full">
                <button
                    onClick={onExitAR}
                    className="pointer-events-auto bg-black/50 p-2 rounded-full text-white backdrop-blur-md shadow-lg active:scale-95"
                >
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>

                <div className={`backdrop-blur-md px-4 py-2 rounded-full border text-white text-xs font-semibold shadow-lg transition-all ${config.bg}`}>
                    <span>{config.text}</span>
                </div>

                <div className="w-10"></div>
            </div>

            {/* Bottom */}
            <div className="flex items-end justify-between w-full">
                
                <button 
                    onClick={onOpenPreview}
                    className="pointer-events-auto w-14 h-14 bg-black/50 rounded-lg border border-white/30 flex items-center justify-center overflow-hidden backdrop-blur-md shadow-lg active:scale-95"
                >
                    {thumbUrl ? (
                        <img src={thumbUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                        <PhotoIcon className="w-7 h-7 text-white" />
                    )}
                </button>
                
                <div className="flex flex-col items-center gap-3">
                    <span className="text-white text-xs bg-black/50 px-3 py-1 rounded-full backdrop-blur-md shadow-lg">
                        {captureCount} Photos
                    </span>
                    <button
                        onClick={onCapture}
                        className={`pointer-events-auto w-16 h-16 bg-white rounded-full border-4 shadow-xl active:scale-95 transition-transform ${config.button}`}
                    />
                </div>

                <div className="w-14"></div>
            </div>
        </div>
    )
}