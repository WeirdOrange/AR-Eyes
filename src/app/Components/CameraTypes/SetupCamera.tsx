import Webcam from "react-webcam";
import { getAdvancedCameraConstraints, type CameraProps } from "./CameraTypes";
import { useCallback, useEffect } from "react";

export function CameraNormalMode ({ 
    webcamRef, 
    baseConstraints, 
    cameraMode,
    focusDistance,
    mediaError
}: CameraProps) {
    const handleDynamicConstraints = useCallback(async () => {
        if (!webcamRef.current || !webcamRef.current.stream) return;

        const videoTrack = webcamRef.current.stream.getVideoTracks()[0];
        if (!videoTrack) return;

        const capabilities = videoTrack.getCapabilities() as any;
        console.log("Capabilities: ", capabilities);
        let advancedConstraints: any = {};

        const supportFocusMode = capabilities.focusMode !== undefined
        const supportManual = supportFocusMode && capabilities.focusMode.includes('manual');
        const supportContinuous = supportFocusMode && capabilities.focusMode.includes('continuous');
        const supportDistance = capabilities.focusDistance !== undefined;

        if (supportFocusMode) {
            const wantManual = cameraMode === "manual" || cameraMode.includes('preset');

            if (wantManual && supportManual) {
                advancedConstraints.focusMode = "manual";

                if (supportDistance) {
                    const min = capabilities.focusDistance.min || 0.0;
                    const max = capabilities.focusDistance.max || 1.0;
                    let targetDist = focusDistance;

                    if (cameraMode === 'preset-close') targetDist = min;
                    if (cameraMode === 'preset-far') targetDist = max;

                    advancedConstraints.focusDistance = Math.max(min, targetDist)
                }
            } else if (supportContinuous) {
                advancedConstraints.focusMode = "continuous"
            }
        }

        // const advancedConstraints = getAdvancedCameraConstraints(cameraMode, focusDistance);

        if (Object.keys(advancedConstraints).length > 0) {
            try {
                await videoTrack.applyConstraints({
                    advanced: [advancedConstraints]
                });
                console.log(`Applied ${cameraMode} constraints:`, advancedConstraints);
            } catch (err) {
                console.warn("Browser/Hardware rejected advanced constrains: ", err);
            }
        }
    }, [webcamRef, cameraMode, focusDistance])

    useEffect(() => {
        handleDynamicConstraints()
    }, [cameraMode, focusDistance, handleDynamicConstraints])

    const getModelLabel = () =>      {
        switch (cameraMode) {
            case 'manual': return `Manual Focus (${Math.round(focusDistance * 100)}%)`;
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
                onUserMedia={handleDynamicConstraints}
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