import { useEffect, useRef, useState } from "react";
import { ARCameraManager, type OverlapStatus } from "./ARCameraManager";
import { ARGuidanceHUD } from "./ARCameraOverlay";

interface ARCameraProps {
    onExit: () => void;
    onPhotoCaptured: (captures: File) => void;
}

export function ARCameraMode ({onExit, onPhotoCaptured}: ARCameraProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const managerRef = useRef<ARCameraManager | null>(null);

    const [isARStarted, setIsARStarted] = useState<boolean>(false);
    const [arSupported, setARSupported] = useState<boolean | null>(null);
    const [capturedImages, setCapturedImages] = useState<File[]>([]);
    const [isCapturing, setIsCapturing] = useState<boolean>(false);

    const [overlapStatus, setOverlapStatus] = useState<OverlapStatus>("FIRST_SHOT");
    const [angleDelta, setAngleDelta] = useState<number>(0);
    
    useEffect(() => {
        if (!canvasRef.current) return;

        const manager = new ARCameraManager(canvasRef.current);
        managerRef.current = manager;

        manager.onSupportedCheck = setARSupported;
        manager.onExit = onExit;
        manager.onCapturesUpdated = (capturedImages) => {
            onPhotoCaptured(capturedImages);
        };

        manager.onOverlapStatusChange = (status, angle) => {
            setOverlapStatus(status);
            setAngleDelta(angle);
        };

        manager.initializeXR();

        return () => {
            manager.dispose();
            managerRef.current = null;
        };

    }, [onExit, onPhotoCaptured]);

    useEffect(() => {
        handleStartAR();
    }, []);

    const handleStartAR = async () => {
        if (!managerRef.current) return;

        await managerRef.current.startARSession();
        setIsARStarted(true);
    }

    const handleCapture = async () => {
        if (!managerRef.current || isCapturing) return;
        setIsCapturing(true);

        const captured = await managerRef.current.takeSnapshot();

        if (captured) {
            setCapturedImages(captured);
            onPhotoCaptured(captured.file)
        }
        setIsCapturing(false);
    }

    if (arSupported === false) {
        return (
            <div className="flex flex-col items-center justify-center w-full h-full bg-black text-white">
                <p className="mb-4">AR is not supported on this device/browser.</p>
                <button onClick={onExit} className="px-4 py-2 bg-blue-600 rounded">Go Back</button>
            </div>
        )
    }

    return (
        <div className="relative w-full h-full bg-black z-5" id="ar-overlay-root">
            <canvas ref={canvasRef} className="w-full h-full outline-none touch-none" />
            
            {!isARStarted && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <button 
                        onClick={handleStartAR}
                        className="px-8 py-4 bg-linear-to-r from-blue-600 to-purple-600 text-white font-bold rounded-full shadow-[0_0_20px_rgba(59,130,246,0.5)] active:scale-95 transition-transform text-lg"
                    >
                        Launch AR Scanner
                    </button>
                </div>
            )}

            {isARStarted && (
                <div className="absolute bottom-30 w-full flex flex-col items-center pointer-events-none z-5 gap-4">
                    {/* <ARGuidanceHUD 
                        status={overlapStatus} 
                        angleDelta={angleDelta} 
                        captureCount={capturedImages.length} 
                        onCapture={handleCapture} 
                    /> */}

                    <div className="flex gap-4">
                        {/* <p className="bg-black/50 text-white px-4 py-2 rounded-full pointer-events-auto">
                            Point camera at a surface
                        </p> */}
                        <button 
                            onClick={handleStartAR}
                            disabled={isCapturing}
                            className={`pointer-events-auto w-16 h-16 bg-black border-4 border-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6)] transition-transform ${isCapturing ? 'opacity-50 scale-90' : 'active:scale-95'}`}
                            aria-label="Take AR Photo"
                        >Is Background Purple?</button>
                    </div>

                    {/* <span className="bg-black/60 backdrop-blur-sm text-white px-4 py-1.5 rounded-full text-xs font-bold border border-white/20 shadow-lg">
                        {capturedImages.length} Captures
                    </span>
                    
                    <button 
                        onClick={handleCapture}
                        disabled={isCapturing}
                        className={`pointer-events-auto w-16 h-16 bg-white border-4 border-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6)] transition-transform ${isCapturing ? 'opacity-50 scale-90' : 'active:scale-95'}`}
                        aria-label="Take AR Photo"
                    /> */}
                </div>
            )}
        </div>
    );

}