import { useState } from "react";

export type CameraCapabilities = MediaCapabilities & Record<string, any>;

export function useCameraCapabilities() {
    const [capabilities, setCapabilities] = useState<CameraCapabilities | null>(null);

    const inspectTrack = (stream: MediaStream | null) => {
        if (!stream) return;
        
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === "function") {
            const caps = track.getCapabilities() as CameraCapabilities;
            setCapabilities(caps);
            console.log("Hardware Capabilities: ", caps);
        } else {
            setCapabilities({} as CameraCapabilities);
        }
    };

    return {capabilities, inspectTrack};
}