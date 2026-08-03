import Webcam from "react-webcam";

export interface ExtendedMediaTrackConstraints extends MediaTrackConstraints{
    advanced ?:Array<Record<string, any>>;
}

export interface CameraProps {
    webcamRef : React.RefObject<Webcam>;
    deviceId: string;
    baseConstraints : MediaTrackConstraints;
    mediaError ?: (error: string | DOMException) => void;
}

type CameraMode = "normal" | "manual" | "preset-close" | "preset-far" | "ar";

export const getCameraConstraints = (
    mode : CameraMode,
    deviceId : string,
    facingMode : string,
    manualFocusDistance: number = 0.5
) : ExtendedMediaTrackConstraints => {
    
    const baseConstraints : ExtendedMediaTrackConstraints = {
        // Force the highest practical resolution
        width: { ideal: 3840 }, 
        height: { ideal: 2160 },
        
        // Limit frame rate to save processing power
        frameRate: { ideal: 30, max: 30 },
    }

    if (deviceId) {
        baseConstraints.deviceId = {exact : deviceId};
    } else {
        baseConstraints.facingMode = facingMode;
    }

    switch (mode) {
        case 'manual':
            return {
                ...baseConstraints,
                advanced : [{
                    focusMode : "manual",
                    focusDistance : manualFocusDistance
                }]
            }
        case 'preset-close':
            return {
                ...baseConstraints,
                advanced : [{
                    focusMode : "manual",
                    focusDistance : 0.1
                }]
            }
        case 'preset-far':
            return {
                ...baseConstraints,
                advanced : [{
                    focusMode : "manual",
                    focusDistance : 1.0
                }]
            }
        case 'ar':
            return {
                ...baseConstraints,
                advanced : [{
                    focusMode : "continuous",
                }]
            }
        case 'normal':
            return baseConstraints;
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