import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { ArrowLeftIcon, PhotoIcon } from '@heroicons/react/24/solid'

import placeholder from "../assets/placeholderIMG.png"
import { CameraNormalMode } from "../Components/CameraTypes/SetupCamera.tsx";
import { getBaseCameraConstraints, type ManualCameraProps } from "../Components/CameraTypes/CameraTypes.ts";
import { useCameraCapabilities } from "../Components/CameraTypes/useCameraCapabilities.ts";
import { ManualCameraControlPanel } from "../Components/CameraTypes/ManualCameraControls.tsx";

export default function ConnectCameraPage() {
    const [deviceId, setDeviceId] = useState('');
    const [devices, setDevices] = useState([]);
    const [cameraMode, setCameraMode] = useState<'normal' | 'manual' | 'preset-close' | 'preset-far' | 'ar'>('normal');
    const [isCameraOpened, setIsCameraOpened] = useState(true);

    const [cameraSettings, setCameraSettings] = useState<ManualCameraProps>({});
    const {capabilities, inspectTrack} = useCameraCapabilities();
    const [focusDistance, setFocusDistance] = useState(0.5); // Only used if mode === 'manual'

    const webcamRef = useRef(null);
    const [images, setImages] = useState<string[]>([]);
    const [showFlash, setShowFlash] = useState(false);
    const [viewImage, setViewImage] = useState(false);
    const [hasCamera, setHasCamera] = useState(true);
    const [facingMode, setFacingMode] = useState('user'); // 'user' for front, 'environment' for back

    // ONLY Re-fetch when one of these 4 things changes
    const videoConstraints = useMemo(() => {
        return getBaseCameraConstraints(
            deviceId, 
            facingMode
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

    const handleCameraError = (error: string | DOMException) => {
        console.error("Webcam error: ", error);
        setHasCamera(false);
    };

    const triggerFlash = () => {
        setShowFlash(true);
        setTimeout(() => setShowFlash(false), 150);
    }

    const capturePhoto = useCallback(async () => {
        if (!webcamRef.current || !webcamRef.current.video || !webcamRef.current.video.srcObject) {
            // Fallback
            if (webcamRef.current) {
                const imageSrc = webcamRef.current.getScreenshot();
                if (images) return setImages(prev => [...prev, imageSrc]);
                setImages(imageSrc)
            }
            triggerFlash();
            return;
        }
        
        const stream = webcamRef.current.video.srcObject as MediaStream;
        const videoTrack = stream.getVideoTracks()[0];

        try {
            const imageCapture = new (window as any).ImageCapture(videoTrack);
            const photoBlob = await imageCapture.takePhoto();

            const highResImageUrl = URL.createObjectURL(photoBlob);
            setImages(prev => [...prev, highResImageUrl]);
        } catch (error) {
            console.warn("ImageCapture API failed or unsupported. Falling back to video frame.", error);
            const fallbackSrc = webcamRef.current.getScreenshot();
            if (fallbackSrc) setImages(prev => [...prev, fallbackSrc]);
        }
        triggerFlash();
    }, [webcamRef]);

    const switchCamera = () => {
        console.log("Switch Button Clicked");
        setFacingMode((prevMode) => (prevMode === 'user' ? 'environment' : 'user'));
    };

    const clearPreview = () => {
        setImages(null);
    };

    const handleStreamReady = (stream: MediaStream) => {
        inspectTrack(stream);
    }

    useEffect(() => {
        console.log("Current Images: ", images)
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
    }, [handleDevices, hasCamera, navigator.mediaDevices]);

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
                                Small Objects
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
                {showFlash && (
                    <div className="absolute inset-0 z-40 bg-white opacity-80 pointer-events-none transition-opacity duration-100" />
                )}

                <div className="relative grow bg-dark-blue w-full h-full items-center justify-center">
                    {hasCamera && isCameraOpened ? (
                        <CameraNormalMode 
                            webcamRef={webcamRef} 
                            deviceId={deviceId}
                            baseConstraints={videoConstraints} 
                            cameraMode={cameraMode}
                            settings={cameraSettings}
                            onStreamReady = {handleStreamReady}
                            mediaError={handleCameraError} 
                            />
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
                        <button type="button" className="flex hover:bg-comfort-navy items-center"
                        onClick={() => setViewImage(true)}>
                            {images.length > 0 ? (
                                <div className="w-12 h-12 mr-2 content-center" >
                                    <img src={images} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-0.5 border-white shadow-2xl object-contain" />
                                </div>
                            ): (
                                <PhotoIcon className="w-6 mr-2" />
                            )}

                            <h3 className="font-light shrink-0 text-xs text-light-purple">12 Images Taken</h3>
                        </button>
                    </div>
                    
                    <div className="w-full">
                    {/* Bottom Controls */}
                    {hasCamera && (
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

                    {cameraMode === 'manual' && hasCamera && (
                        <div className="absolute -top-12 text-xs font-mono w-full h-8 bg-camera-bg text-light-white text-center content-center">
                            <div className="flex items-center gap-4">
                                {/* <span className="text-white text-xs">Near</span>
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="1" 
                                    step="0.05" 
                                    value={focusDistance}
                                    onChange={(e) => setFocusDistance(parseFloat(e.target.value))}
                                    className="w-full accent-light-purple"
                                />
                                <span className="text-white text-xs">Far</span> */}
                                <ManualCameraControlPanel 
                                    settings={cameraSettings}
                                    capabilities={capabilities}
                                    onChange={(updatedSettings) => {
                                        setCameraSettings(prev => ({...prev, ...updatedSettings}))
                                    }}
                                />
                            </div>
                        </div>
                    )}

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
            {cameraMode === 'manual' && hasCamera && (
                        // <div className="absolute -top-12 text-xs font-mono w-full h-8 bg-camera-bg text-light-white text-center content-center">
                        //     <div className="flex items-center gap-4">
                        //         {/* <span className="text-white text-xs">Near</span>
                        //         <input 
                        //             type="range" 
                        //             min="0" 
                        //             max="1" 
                        //             step="0.05" 
                        //             value={focusDistance}
                        //             onChange={(e) => setFocusDistance(parseFloat(e.target.value))}
                        //             className="w-full accent-light-purple"
                        //         />
                        //         <span className="text-white text-xs">Far</span> */}
                                
                        //     </div>
                        // </div>
                        <ManualCameraControlPanel 
                            settings={cameraSettings}
                            capabilities={capabilities}
                            onChange={(updatedSettings) => {
                                setCameraSettings(prev => ({...prev, ...updatedSettings}))
                            }}
                        />
                    )}
                    
            {/* images Preview */}
            {viewImage && images && (
                <div className="absolute top-0 left-0 z-30 w-full h-full bg-black bg-opacity-90 flex flex-col items-center justify-center">
                    <h3 className="text-xl font-bold text-white mb-4">Review images</h3>
                    <img src={images} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-2 border-white shadow-2xl object-contain" />
                    
                    {/* {images.map((item) => (
                        <>
                         <img src={images} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-2 border-white shadow-2xl object-contain" />
                        <div key={`${item.file.name}-${item.file.lastModified}`} className={`
                                    w-full h-12 cursor-pointer rounded transition-all flex justify-between items-center
                                    ${selectedIds.has(`${item.file.name}-${item.file.lastModified}`) ? 'bg-light-blue' : 'bg-light-white'}
                                    `}
                        onClick={() => toggleImageSelection(`${item.file.name}-${item.file.lastModified}`)}
                        >
                            <div className="w-8 ml-2">
                                <CheckBox isSelected={selectedIds.has(`${item.file.name}-${item.file.lastModified}`)} />
                            </div>
                            {item.file.type.startsWith("images/") ? (
                                <img
                                src={item.url}
                                alt="preview"
                                className="h-full p-1 aspect-square object-contain"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded bg-gray-200 text-gray-500 font-bold flex items-center justify-center text-xxs uppercase shrink-0">
                                Doc
                                </div>
                            )}
                            <div className="pl-4 pr-4 w-full">
                                <p className="text-left truncate text-xs font-dm text-black">{item.file.name}</p>
                                <p className="text-left truncate text-xs font-barlow text-purple-gray">({(item.file.size / 1024).toFixed(1)} KB)</p>
                            </div>
    
                            {selectedIds.has(`${item.file.name}-${item.file.lastModified}`) && (
                                <div className="pr-2 h-4">
                                    <button type="button" className="px-2 py-1 text-xs bg-red-500 text-white" onClick={(e) => handleDeleteIndividual(item.id, e)}>Remove</button>
                                </div>
                            )}
                        </div>
                        </>
                    ))} */}

                    <div className="flex gap-4 mt-2">
                        <button onClick={() => setViewImage(false)} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                            Close Preview
                        </button>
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