import Webcam from "react-webcam";

export interface ExtendedMediaTrackConstraints extends MediaTrackConstraints{
    advanced ?:Array<Record<string, any>>;
}

export type CameraMode = "normal" | "manual" | "preset-close" | "preset-far" | "ar";

export interface CameraProps {
    webcamRef : React.RefObject<Webcam>;
    deviceId: string;
    baseConstraints : MediaTrackConstraints;
    cameraMode: CameraMode;
    focusDistance: number;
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
    manualFocusDistance: number = 0.5
) : Record<string, any> => {
    switch (mode) {
        case 'manual':
            return { focusMode: "manual", focusDistance: manualFocusDistance };
        
        case 'preset-close':
            return { focusMode: "preset-close", focusDistance: 0.1 };
        
        case 'preset-far':
            return { focusMode: "preset-far", focusDistance: 1.0 };

        case 'ar':
            return { focusMode: "ar", focusDistance: manualFocusDistance };

        default:
            return { focusMode: "normal", focusDistance: "continuous" };
    }
}



    // // Photogrammetry demands high resolution; request ideal 4K/1080p dimensions
    // const videoConstraints = {
    //     // Force the highest practical resolution
    //     width: { ideal: 3840 }, 
    //     height: { ideal: 2160 },
        
    //     // Limit frame rate to save processing power
    //     frameRate: { ideal: 30, max: 30 },

    //     advanced: [
    //         {
    //             focusMode: "manual",
    //             focusDistance: 0.1
    //         },
    //         {whiteBalanceMode: "manual"}, // Highly experimental in web browsers
    //     ]
    // };