/* eslint-disable @typescript-eslint/no-explicit-any */
import Webcam from "react-webcam";

export interface ExtendedMediaTrackConstraints extends MediaTrackConstraints{
    advanced ?:Array<Record<string, any>>;
}

export type CameraMode = "normal" | "manual" | "preset-close" | "preset-far" | "ar";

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
            break;
        
        case 'preset-close':
            if (hasFocusMode) {
                advanced.focusMode = "preset-close";
                advanced.focusDistance = distRange.min;
            }
            break;
        
        case 'preset-far':
           if (hasFocusMode) {
                advanced.focusMode = "preset-far";
                advanced.focusDistance = distRange.max;
            }
            break;

        case 'ar':
            if (hasFocusMode) {
                advanced.focusMode = "ar";
                advanced.focusDistance = 0.5;
            }
            break;
        
        case 'normal':
        default:
            if (capabilities.focusMode?.includes("continuous")) {
                advanced.focusMode = "continuous";
            }
            break;
    }

    // Exposure & ISO
    if (capabilities.exposureMode?.includes("manual") && settings.exposureMode === "manual") {
        advanced.exposureMode = "manual";
        if (capabilities.iso && settings.iso) {
            advanced.iso = settings.iso;
        }
    } else if (settings.exposureCompensation !== undefined && capabilities.exposureCompensation) {
        advanced.exposureCompensation = settings.exposureCompensation;
    }

    // White Balance & Temperature
    if (capabilities.whiteBalanceMode?.includes("manual") && settings.whiteBalanceMode === "manual") {
        advanced.whiteBalanceMode = "manual";
        if (settings.colorTemperature && capabilities.colorTemperature) {
            advanced.colorTemperature = settings.colorTemperature;
        }
    }

    // Flashlight
    if (capabilities.torch && settings.torch !== undefined) {
        advanced.torch = settings.torch;
    }

    // Zoom
    if (capabilities.zoom && settings.zoom !== undefined) {
        advanced.zoom = settings.zoom;
    }

    return advanced;
}