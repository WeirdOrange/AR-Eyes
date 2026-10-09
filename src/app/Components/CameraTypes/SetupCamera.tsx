import Webcam from "react-webcam";
import { getAdvancedCameraConstraints, type CameraProps } from "./CameraTypes";
import { useCallback, useEffect } from "react";

export function CameraNormalMode ({ 
    webcamRef, 
    baseConstraints, 
    cameraMode,
    settings,
    onStreamReady,
    mediaError
}: CameraProps) {
    const handleDynamicConstraints = useCallback(async () => {
        if (!webcamRef.current || !webcamRef.current.stream) return;

        const videoTrack = webcamRef.current.stream.getVideoTracks()[0];
        if (!videoTrack) return;

        // const capabilities = videoTrack.getCapabilities() as any;
        const capabilities = typeof videoTrack.getCapabilities === "function" ? videoTrack.getCapabilities() : {};
        console.log("Capabilities: ", capabilities);

        const advancedConstraints: Record<string, any> = {};
        // const advancedConstraints = getAdvancedCameraConstraints(cameraMode, settings);
        
        const supportsManualFocus = capabilities.focusMode?.includes("manual");
        const supportsFocusDistance = capabilities.focusDistance !== undefined;

        if (supportsManualFocus && supportsFocusDistance) {
            switch (cameraMode) {
                case 'manual':
                    advancedConstraints.focusMode = "manual";
                    // Clamp user slider value strictly within the phone's hardware limits
                    advancedConstraints.focusDistance = Math.max(
                        capabilities.focusDistance.min, 
                        Math.min(capabilities.focusDistance.max, settings.focusDistance ?? capabilities.focusDistance.min)
                    );
                    break;
                case 'preset-close':
                    advancedConstraints.focusMode = "manual";
                    advancedConstraints.focusDistance = capabilities.focusDistance.min; 
                    break;
                case 'preset-far':
                    advancedConstraints.focusMode = "manual";
                    advancedConstraints.focusDistance = capabilities.focusDistance.max; 
                    break;
                default:
                    advancedConstraints.focusMode = "continuous";
                    break;
            }
        } else {
            advancedConstraints.focusMode = "continuous";
            
            if (cameraMode !== 'normal' && cameraMode !== 'ar') {
                console.warn(`Manual focus distance is blocked by this device OS. Falling back to continuous auto-focus.`);
            }
        }

        if (capabilities.torch) {
            if (cameraMode === 'preset-close') advancedConstraints.torch = true;
            else if (cameraMode === 'preset-far') advancedConstraints.torch = false;
            else if (settings.torch !== undefined) advancedConstraints.torch = settings.torch;
        }

        if (capabilities.whiteBalanceMode?.includes("manual") && settings.whiteBalanceMode === "manual") {
            advancedConstraints.whiteBalanceMode = "manual";
            if (settings.colorTemperature !== undefined && capabilities.colorTemperature) {
                advancedConstraints.colorTemperature = settings.colorTemperature;
            }
        }

        if (capabilities.exposureMode?.includes("manual") && settings.exposureMode === "manual") {
            advancedConstraints.exposureMode = "manual";
            if (settings.iso !== undefined && capabilities.iso) {
                advancedConstraints.iso = settings.iso;
            }
        } else if (settings.exposureCompensation !== undefined && capabilities.exposureCompensation) {
            advancedConstraints.exposureCompensation = settings.exposureCompensation;
        }

        try {
            
            await videoTrack.applyConstraints({
                ...currentConstraints,
                advanced: [advancedConstraints]
            });
        } catch (err) {
            console.warn("Browser rejected advanced camera constraints:", err);
        }

        if (Object.keys(advancedConstraints).length > 0) {
            try {
                const currentConstraints = videoTrack.getConstraints();

                await videoTrack.applyConstraints({
                    ...currentConstraints,
                    advanced: [advancedConstraints]
                });
                console.log(`Applied ${cameraMode} constraints:`, advancedConstraints);
            } catch (err) {
                console.warn("Browser/Hardware rejected advanced constrains: ", err);
            }
        }
    }, [webcamRef, cameraMode, settings])

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            handleDynamicConstraints();
        }, 100);

        return () => clearTimeout(timeoutId);
    }, [cameraMode, settings, webcamRef, handleDynamicConstraints])

    const handleUserMedia = (stream: MediaStream) => {
        if (onStreamReady) {
            onStreamReady(stream);
        }
    }

    const getModelLabel = () =>      {
        switch (cameraMode) {
            case 'manual': return `Manual Mode`;
            case 'preset-close': return 'Macro Mode';
            case 'preset-far': return 'Landscape Mode';
            case 'ar': return 'AR Mode';
            default: return 'Auto Mode';
        }
    }

    return (
        <>
            <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                screenshotQuality={1}
                onUserMedia={handleUserMedia}
                onUserMediaError={mediaError}
                videoConstraints={baseConstraints}
                className="w-full h-full object-cover"
            />

            {/* Minimalist UI for Different Modes */}
            <div className="absolute top-12 left-4 bg-black/50 text-white px-3 py-1 rounded-bl-md rounded-br-md text-sm">
                {getModelLabel()}
            </div>
        </>
    );
}