/* eslint-disable @typescript-eslint/no-explicit-any */
import Webcam from "react-webcam";

export interface ExtendedMediaTrackConstraints extends MediaTrackConstraints{
    advanced ?:Array<Record<string, any>>;
}

export type CameraMode = "normal" | "manual" | "preset-close" | "preset-far";

export interface ManualCameraProps {
    focusMode?: "continuous" | "manual";
    focusDistance?: number;
    exposureMode?: "continuous" | "manual";
    exposureCompensation?: number;
    iso?: number;
    whiteBalanceMode?: "continuous" | "manual";
    colorTemperature?: number;
    zoom?: number;
    torch?: boolean;
}

export interface CameraProps {
    webcamRef : React.RefObject<Webcam>;
    deviceId: string;
    baseConstraints : MediaTrackConstraints;
    cameraMode: CameraMode;
    settings: ManualCameraProps;
    onStreamReady?: (stream: MediaStream) => void;
    mediaError ?: (error: string | DOMException) => void;
}

// Initailizing Camera Resolution and Selection
export const getBaseCameraConstraints = (deviceId: string, facingMode: string): MediaTrackConstraints => {
    
    const baseConstraints : ExtendedMediaTrackConstraints = {
        // Force the highest practical resolution
        width: { ideal: 3840 }, 
        height: { ideal: 2160 },
        
        // Limit frame rate to save processing power
        frameRate: { ideal: 30, max: 30 },
    }

    if (deviceId) {
        baseConstraints.deviceId = {exact: deviceId};
    } else {
        baseConstraints.facingMode = facingMode;
    }

    return baseConstraints
}

export const getAdvancedCameraConstraints = (
    mode : CameraMode,
    settings: ManualCameraProps,
    capabilities: any ={}
) : Record<string, any> => {
    const advanced: Record<string, any> = {};

    const hasFocusMode = capabilities.focusMode?.includes("manual");
    const distRange = capabilities.focusDistance || {min: 0.1, max: 1.0};
    const isoRange = capabilities.iso || {min: 50, max:3200};

    switch (mode) {
        case 'manual':
            if (hasFocusMode) {
                advanced.focusMode = settings.focusMode || "manual";
                if (settings.focusDistance !== undefined) {
                    advanced.focusDistance = Math.min(
                        Math.max(settings.focusDistance, distRange.min),
                        distRange.max
                    );
                }
            }
            if (capabilities.torch && settings.torch !== undefined) {
                advanced.torch = settings.torch;
            }
            if (capabilities.iso && settings.iso !== undefined) {
                advanced.exposureMode = "manual";
                advanced.iso = settings.iso;
            }
            if (capabilities.colorTemperature && settings.colorTemperature !== undefined) {
                advanced.whiteBalanceMode = "manual";
                advanced.colorTemperature = settings.colorTemperature;
            }
            break;
        
        case 'preset-close':
            if (hasFocusMode) {
                advanced.focusMode = "preset-close";
                advanced.focusDistance = distRange.min;
            }
            if (capabilities.torch) {
                advanced.torch = true;
            }
            if (capabilities.exposure?.includes("manual") && capabilities.iso) {
                advanced.exposureMode = "manual";
                advanced.iso = isoRange.min;
            }
            break;
        
        case 'preset-far':
           if (hasFocusMode) {
                advanced.focusMode = "preset-far";
                advanced.focusDistance = distRange.max;
            }
            if (capabilities.torch) {
                advanced.torch = false;
            }
            if (capabilities.whiteBalanceMode?.includes("manual") && capabilities.colorTemperature) {
                advanced.whiteBalanceMode = "manual";
                advanced.colorTemperature = 5500;
            }
            break;

        // case 'ar':
        //     if (hasFocusMode) {
        //         advanced.focusMode = "ar";
        //         advanced.focusDistance = 0.5;
        //     }
        //     break;
        
        case 'normal':
        default:
            if (capabilities.focusMode?.includes("continuous")) {
                advanced.focusMode = "continuous";
            }
            if (capabilities.exposureMode?.includes("continuous")) {
                advanced.exposureMode = "continuous";
            }
            if (capabilities.whiteBalanceMode?.includes("continuous")) {
                advanced.whiteBalanceMode = "continuous";
            }
            if (capabilities.torch) {
                advanced.torch = false;
            }
            break;
    }

    return advanced;
}