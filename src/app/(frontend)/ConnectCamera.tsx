import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { ArrowLeftIcon, PhotoIcon } from '@heroicons/react/24/solid'

import placeholder from "../assets/placeholderIMG.png"
import { CameraNormalMode } from "../Components/CameraTypes/SetupCamera.tsx";
import { getCameraConstraints } from "../Components/CameraTypes/CameraTypes.tsx";

export default function ConnectCameraPage() {
    const [deviceId, setDeviceId] = useState('');
    const [devices, setDevices] = useState([]);
    const [cameraMode, setCameraMode] = useState<'normal' | 'manual' | 'preset-close' | 'preset-far' | 'ar'>('normal');
    const [isCameraOpened, setIsCameraOpened] = useState(false);
    const [focusDistance, setFocusDistance] = useState(0.5); // Only used if mode === 'manual'

    const webcamRef = useRef(null);
    const [image, setImage] = useState(null);
    const [hasCamera, setHasCamera] = useState(true);
    const [facingMode, setFacingMode] = useState('user'); // 'user' for front, 'environment' for back

    // ONLY Re-fetch when one of these 4 things changes
    const videoConstraints = useMemo(() => {
        return getCameraConstraints(
            cameraMode, 
            deviceId, 
            facingMode, 
            focusDistance
        );
    }, [cameraMode, deviceId, facingMode, focusDistance]);

    const handleDevices = useCallback(
        (mediaDevices: any[]) => {
        const videoDevices = mediaDevices.filter(({ kind }) => kind === 'videoinput');
        setDevices(videoDevices);
        
        // Default to the first found camera if none is selected
        if (videoDevices.length > 0 && !deviceId) {
            setDeviceId(videoDevices[0].deviceId);
        }
        },
        [deviceId]
    );

    const handleCameraError = (error: Error) => {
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
                {/* <NavigationBar /> */}
                <div className="header flex justify-between w-full h-12 items-center bg-camera-bg">
                    <div className="pl-4">
                        <button className="flex px-4 py-1 text-purple-gray hover:font-bold hover:text-light-white"
                        onClick={() => window.location.href = "/model-creation"}>
                            <ArrowLeftIcon className="w-4 mr-2" />
                            <p className="text-sm">Back</p>
                        </button>
                    </div>

                    <div className="flex snap-x snap-mandatory">
                        <button onClick={() => setCameraMode('manual')} className={cameraMode === 'manual' ? 
                            'snap-center shrink-0 font-bold text-light-purple p-4 transition-all' : 
                            'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                Manual
                        </button>
                        <button onClick={() => setCameraMode('normal')} className={cameraMode === 'normal' ? 
                            'snap-center shrink-0 font-bold text-light-purple p-4 transition-all' : 
                            'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                Normal
                        </button>
                        <button onClick={() => setCameraMode('preset-close')} className={cameraMode === 'preset-close' ?
                             'snap-center shrink-0 font-bold text-light-purple p-4 transition-all' : 
                             'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                Macro
                        </button>
                        <button onClick={() => setCameraMode('preset-far')} className={cameraMode === 'preset-far' ?
                            'snap-center shrink-0 font-bold text-light-purple p-4 transition-all' : 
                            'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                Landscape
                        </button>
                        <button onClick={() => setCameraMode('ar')} className={cameraMode === 'ar' ? 
                            'snap-center shrink-0 font-bold text-light-white p-4 transition-all' : 
                            'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                AR Guided
                        </button>
                        <button onClick={() => setIsCameraOpened(false)} className={isCameraOpened === false ? 
                            'snap-center shrink-0 font-bold text-light-purple transition-all' : 
                            'font-light shrink-0 text-xs text-purple-gray p-2'}>
                                Closed
                        </button>
                    </div>
                    
                    <div className="pr-8">
                        <h4 className="text-xs md:text-base text-purple-gray font-barlow font-bold italic tracking-wider pl-8">
                            AR-EYES
                        </h4>
                    </div>
                </div>
            </div>

            <div className="h-screen">
                {/* Main Camera Feed */}
                <div className="relative grow bg-dark-blue w-full h-full items-center justify-center">
                    {hasCamera && isCameraOpened ? (
                        <CameraNormalMode webcamRef={webcamRef} baseConstraints={videoConstraints} mediaError={handleCameraError} />
                    ): (
                        <div className="relative items-center justify-center w-full h-full">
                            <img src={placeholder} alt='No camera detected' className='w-full h-full object-cover'/>
                            
                            <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
                            
                            {/* The Button */}
                            <button 
                                className="pointer-events-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg shadow-2xl transition duration-200"
                                onClick={() => {setHasCamera(true); setIsCameraOpened(true)}}
                            >
                                Refresh Camera
                            </button>

                            </div>
                        </div>
                    )}
                </div>

                    <div className="footbar absolute z-20 w-full h-20 bottom-0 bg-camera-bg bg-opacity-90 flex justify-between items-center gap-6 shadow-[0_-4px_6px_rgba(0,0,0,0.1)]">
                        <div className="w-full text-left m-4">
                            <button type="button" className="flex p-4 hover:bg-comfort-navy items-center"
                            onClick={() => window.location.href = "/Input-Gallery"}>
                                <PhotoIcon className="w-6 mr-2" />
                                <h3 className="font-light shrink-0 text-xs text-light-purple">12 Images Taken</h3>
                            </button>
                        </div>
                        
                        <div className="w-full">
                        {/* Bottom Controls */}
                        {hasCamera && !image && (
                            <div className="w-full flex justify-evenly items-center">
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
                            </div>
                        )}
                        </div>

                        <div className="w-full text-right p-4">
                            <select 
                                value={deviceId} 
                                onChange={(e) => setDeviceId(e.target.value)}
                                className="font-barlow p-2 font-sm bg-camera-bg"
                            >
                                {devices.map((device, key) => (
                                <option key={device.deviceId} value={device.deviceId}
                                className="font-barlow text-black bg-white">
                                    {device.label || `Camera ${key + 1}`}
                                </option>
                                ))}
                            </select>
                        </div>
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