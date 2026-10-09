import { useEffect, useRef, useState } from "react";
import { ARCameraManager, type CaptureProps } from "./ARCameraManager";

interface ARCameraProps {
    onExit: () => void;
    onPhotoCaptured: (captures: CaptureProps[]) => void;
}

export function ARCameraMode ({onExit, onPhotoCaptured}: ARCameraProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const managerRef = useRef<ARCameraManager | null>(null);

    const [isARStarted, setIsARStarted] = useState<boolean>(false);
    const [arSupported, setARSupported] = useState<boolean | null>(null);
    const [capturedImages, setCapturedImages] = useState<CaptureProps[]>([]);
    const [isCapturing, setIsCapturing] = useState<boolean>(false);
    
    useEffect(() => {
        if (!canvasRef.current) return;

        const manager = new ARCameraManager(canvasRef.current);
        managerRef.current = manager;

        manager.onSupportedCheck = setARSupported;
        manager.onExit = onExit;
        manager.onCapturesUpdated = (capturedImages) => {
            onPhotoCaptured(capturedImages);
        }

        manager.initializeXR();

        return () => {
            manager.dispose();
            managerRef.current = null;
        }

    }, [onExit, onPhotoCaptured]);

    useEffect(() => {
        handleStartAR();
    }, []);

    const handleStartAR = async () => {
        console.log("Clicked Start AR");
        if (!managerRef.current) return;

        console.log("Starting AR");
        await managerRef.current.startARSession();
        setIsARStarted(true);
        console.log("AR Started")
    }

    const handleCapture = async () => {
        if (!managerRef.current || isCapturing) return;
        setIsCapturing(true);
        await managerRef.current.takeSnapshot();
        const captured = await managerRef.current.capturedImages;
        setCapturedImages(captured);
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
        <div className="relative w-full h-full bg-black z-50" id="ar-overlay-root">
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
                <div className="absolute bottom-10 w-full flex flex-col items-center pointer-events-none z-50 gap-4">
                    <p className="bg-black/50 text-white px-4 py-2 rounded-full pointer-events-auto">
                        Point camera at a surface
                    </p>

                    <span className="bg-black/60 backdrop-blur-sm text-white px-4 py-1.5 rounded-full text-xs font-bold border border-white/20 shadow-lg">
                        {capturedImages.length} Captures
                    </span>
                    
                    {/* <button 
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