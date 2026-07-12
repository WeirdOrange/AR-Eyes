'use client'
import { useRef, useState, useCallback, useEffect } from "react";
import Webcam from 'react-webcam';

import NavigationBar from "../Components/NavigationBar.tsx";
import placeholder from "../assets/placeholderIMG.png"

export default function ConnectCameraPage() {
    const [deviceId, setDeviceId] = useState('');
    const [devices, setDevices] = useState([]);

    const webcamRef = useRef(null);
    const [image, setImage] = useState(null);
    const [hasCamera, setHasCamera] = useState(true);
    const [facingMode, setFacingMode] = useState('user'); // 'user' for front, 'environment' for back

    const handleDevices = useCallback(
        (mediaDevices) => {
        const videoDevices = mediaDevices.filter(({ kind }) => kind === 'videoinput');
        setDevices(videoDevices);
        
        // Default to the first found camera if none is selected
        if (videoDevices.length > 0 && !deviceId) {
            setDeviceId(videoDevices[0].deviceId);
        }
        },
        [deviceId]
    );

    const handleCameraError = (error) => {
        console.error("Webcam error: ", error);
        setHasCamera(false);
    };

    const capturePhoto = useCallback(() => {
        if (webcamRef.current) {
            const imageSrc = webcamRef.current.getScreenshot();
            setImage(imageSrc);
        }
    }, [webcamRef]);

    const switchCamera = () => {
        console.log("Switch Button Clicked");
        setFacingMode((prevMode) => (prevMode === 'user' ? 'environment' : 'user'));
    };

    const clearPreview = () => {
        setImage(null);
    };

    // Photogrammetry demands high resolution; request ideal 4K/1080p dimensions
    const videoConstraints = {
        // Force the highest practical resolution
        width: { ideal: 3840 }, 
        height: { ideal: 2160 },
        
        // Limit frame rate to save processing power
        frameRate: { ideal: 30, max: 30 },

        advanced: [
            {
                focusMode: "manual",
                focusDistance: 0.1
            },
            {whiteBalanceMode: "manual"}, // Highly experimental in web browsers
        ]
    };

    if (deviceId) {
        // If a specific camera is selected from the dropdown, force the browser to use it
        videoConstraints.deviceId = { exact: deviceId };
    } else {
        // Fallback to facingMode if no specific device is selected yet
        videoConstraints.facingMode = facingMode;
    }

    useEffect(() => {
        navigator.mediaDevices.enumerateDevices().then(handleDevices);
        console.log(videoConstraints)
        
        // Function to check if any video inputs currently exist
        const checkCameras = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(device => device.kind === 'videoinput');
                
                if (videoDevices.length === 0) {
                    setHasCamera(false);
                }
            } catch (error) {
                console.error("Error checking devices:", error);
                setHasCamera(false);
            }
        };

        // Check immediately on load
        checkCameras();

        // Listen for hardware changes (e.g., unplugging a USB webcam)
        navigator.mediaDevices.addEventListener('devicechange', checkCameras);

        // Cleanup listener when component unmounts
        return () => {
            navigator.mediaDevices.removeEventListener('devicechange', checkCameras);
        };
    }, [handleDevices, hasCamera]);

    return (
        <div className="relative bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="absolute top-0 z-12 w-full h-full">
                <NavigationBar />
                <div className="header w-full h-12 bg-camera-bg">
                    <select 
                        value={deviceId} 
                        onChange={(e) => setDeviceId(e.target.value)}
                        style={{ padding: '8px', fontSize: '16px' }}
                    >
                        {devices.map((device, key) => (
                        <option key={device.deviceId} value={device.deviceId}>
                            {device.label || `Camera ${key + 1}`}
                        </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="h-screen">
                {/* Main Camera Feed */}
                <div className="relative grow bg-dark-blue w-full h-full items-center justify-center">
                    {hasCamera ? (
                        <>
                        <Webcam
                            key={facingMode}
                            audio={false}
                            ref={webcamRef}
                            screenshotFormat="image/jpeg"
                            screenshotQuality={1} // Force maximum quality for JPEG
                            onUserMediaError={handleCameraError} 
                            videoConstraints={videoConstraints}
                            className="w-full h-full object-cover"
                        />
                        <h2 className="text-black">{deviceId}</h2>
                        </>
                    ): (
                        <div className="items-center justify-center w-full h-full">
                            <h1>AHA! I DID IT</h1>
                            <img src={placeholder} alt='No camera detected' className='w-full h-full object-cover'/>
                            <button 
                                onClick={() => setHasCamera(true)} // Tries to mount the webcam again
                                className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition"
                            >
                                Retry Camera Connection
                            </button>
                        </div>
                    )}
                </div>

                    <div className="footbar absolute z-20 w-full h-24 bottom-0 bg-camera-bg bg-opacity-90 flex justify-center items-center gap-6 shadow-[0_-4px_6px_rgba(0,0,0,0.1)]">
                        {/* Bottom Controls */}
                        {hasCamera && !image && (
                            <>
                            <button
                                onClick={switchCamera}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                            >
                                Flip Camera
                            </button>
                            <button
                                onClick={capturePhoto}
                                className="px-8 py-2 bg-green-600 text-white rounded-full shadow-lg hover:bg-green-700 transition font-bold text-lg"
                            >
                                Snap
                            </button>
                            </>
                        )}
                    </div>
            </div>
            
            {/* Image Preview */}
            {image && (
                <div className="absolute top-0 left-0 z-30 w-full h-full bg-black bg-opacity-90 flex flex-col items-center justify-center">
                    <h3 className="text-xl font-bold text-white mb-4">Review Image</h3>
                    <img src={image} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-2 border-white shadow-2xl object-contain" />
                    
                    <div className="flex gap-4 mt-2">
                        <button onClick={clearPreview} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                            Retake
                        </button>
                        <button className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition">
                            Keep / Upload
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}