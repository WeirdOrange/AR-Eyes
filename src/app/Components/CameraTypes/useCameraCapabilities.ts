import { useState } from "react";

export function useCameraCapabilities() {
    const [capabilities, setCapabilities] = useState(null);

    const inspectTrack = (stream: MedisStream | null) => {
        if (!stream) return;
        
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === "function") {
            const caps = track.getCapabilities();
            setCapabilities(caps);
            console.log("Hardware Capabilities: ", caps);
        }
    };

    return {capabilities, inspectTrack};
}