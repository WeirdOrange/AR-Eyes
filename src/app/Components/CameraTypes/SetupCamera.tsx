import Webcam from "react-webcam";
import type { CameraProps } from "./CameraTypes";

export function CameraNormalMode ({ webcamRef, deviceId, baseConstraints, mediaError }: CameraProps) {

    return (
        <>
            <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                screenshotQuality={1}
                onUserMediaError={mediaError}
                videoConstraints={baseConstraints}
                className="w-full h-full object-cover"
            />
            {/* Minimalist UI for Normal Mode */}
            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-md text-sm">
                Auto Mode
            </div>
        </>
    );
}