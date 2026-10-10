import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { ArrowLeftIcon, PhotoIcon } from '@heroicons/react/24/solid';

import placeholder from "../assets/placeholderIMG.png"
import { CameraNormalMode } from "../Components/CameraTypes/SetupCamera.tsx";
import { getBaseCameraConstraints, type ManualCameraProps } from "../Components/CameraTypes/CameraTypes.ts";
import { useCameraCapabilities } from "../Components/CameraTypes/useCameraCapabilities.ts";
import { ManualCameraControlPanel } from "../Components/CameraTypes/ManualCameraControls.tsx";
import { useNavigate } from "react-router-dom";
import { useImageStore } from "../Components/ModelComponents/ModelStore.ts";
import { PresetStatus } from "../Components/CameraTypes/PresetStatus.tsx";
import { ARCameraMode } from "../Components/CameraTypes/ARMode.tsx";
import { ARCameraManager, type OverlapStatus } from "../Components/CameraTypes/ARCameraManager.ts";
import { ARGuidanceHUD } from "../Components/CameraTypes/ARCameraOverlay.tsx";

export default function ConnectCameraPage() {
    const [deviceId, setDeviceId] = useState('');
    const [devices, setDevices] = useState([]);
    const [cameraMode, setCameraMode] = useState<'normal' | 'manual' | 'preset-close' | 'preset-far' | 'ar'>('normal');
    const [isCameraOpened, setIsCameraOpened] = useState(true);

    const [cameraSettings, setCameraSettings] = useState<ManualCameraProps>({});
    const {capabilities, inspectTrack} = useCameraCapabilities();
    const [focusDistance, setFocusDistance] = useState(0.5); // Only used if mode === 'manual'

    const webcamRef = useRef(null);
    const arCanvasRef = useRef<HTMLCanvasElement>(null);
    const arManagerRef = useRef<ARCameraManager | null>(null);
    const [arSupported, setARSupported] = useState<boolean>(false);
    
    const [overlapStatus, setOverlapStatus] = useState<OverlapStatus>("FIRST_SHOT");
    const [angleDelta, setAngleDelta] = useState<number>(0);

    const [images, setImages] = useState<File[]>([]);
    const [showFlash, setShowFlash] = useState(false);
    const [viewImage, setViewImage] = useState(false);
    const [hasCamera, setHasCamera] = useState(true);
    const [facingMode, setFacingMode] = useState('environment'); // 'user' for front, 'environment' for back

    useEffect(() => {
        if (!arCanvasRef.current) return;
        console.log("This is running for some time now")

        const manager = new ARCameraManager(arCanvasRef.current);
        arManagerRef.current = manager;

        manager.onSupportedCheck = setARSupported;
        manager.onExit = () => {
            setCameraMode('normal');
            manager.stopEngine();
        }

        manager.onOverlapStatusChange = (status, angle) => {
            setOverlapStatus(status);
            setAngleDelta(angle);
        }

        manager.initializeXR();

        return () => {
            manager.dispose();
        }
    }, [])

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
        const generateFileName = () => `arEyes_${Date.now()}.jpg`;
        const base64ToFile = async (base64String: string, filename:string) => {
            const res = await fetch(base64String);
            const blob = await res.blob();
            return new File([blob], filename, {type: "image/jpeg"});
        }

        if (!webcamRef.current || !webcamRef.current.video || !webcamRef.current.video.srcObject) {
            // Fallback
            if (webcamRef.current) {
                const imageSrc = webcamRef.current.getScreenshot();
                if (imageSrc) {
                    const file = await base64ToFile(imageSrc, generateFileName());
                    setImages(prev => [...prev, file]);
                }
            }
            triggerFlash();
            return;
        }
        
        const stream = webcamRef.current.video.srcObject as MediaStream;
        const videoTrack = stream.getVideoTracks()[0];

        try {
            const imageCapture = new (window as any).ImageCapture(videoTrack);
            const photoBlob = await imageCapture.takePhoto();

            const file = new File([photoBlob], generateFileName())
            setImages(prev => [...prev, file]);
        } catch (error) {
            console.warn("ImageCapture API failed or unsupported. Falling back to video frame.", error);
            const fallbackSrc = webcamRef.current.getScreenshot();
            if (fallbackSrc) {
                const file = await base64ToFile(fallbackSrc, generateFileName());
                setImages(prev => [...prev, file]);
            }
        }
        triggerFlash();
    }, [webcamRef]);

    const switchCamera = () => {
        console.log("Switch Button Clicked");
        setFacingMode((prevMode) => (prevMode === 'user' ? 'environment' : 'user'));
    };

    const clearPreview = () => {
        setImages([]);
    };

    const handleStreamReady = (stream: MediaStream) => {
        inspectTrack(stream);
    }

    const handleARCapture = async () => {
        console.log("Clicked AR Capture")
        if (!arManagerRef.current) return;

        const captureData = await arManagerRef.current.takeSnapshot();
        if (captureData?.file) {
            setImages((prev: File[]) => [...prev, captureData.file])
            triggerFlash();
        }
        console.log("Completed ARCapture Function");
    }
    
    const navigate = useNavigate();
    const setImageStore = useImageStore((state) => state.setImages);

    const handleUploadSubmit = () => {
        if (images.length === 0) {
            alert(`Please select files first`);
        };

        setImageStore(images);
        navigate('/Input-Gallery');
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
        <div className="relative bg-light-white w-full min-h-dvh items-center justify-center overflow-hidden">
            
                <canvas ref={arCanvasRef} 
                className={`absolute inset-0 w-full h-full outline-none touch-none ${
                    cameraMode === 'ar' ? 'z-30 opacity-100' : 'z-[-1] opacity-0'
                }`} />

            <div 
                id="ar-overlay-root" 
                className={`absolute inset-0 w-full h-full bg-transparent transition-opacity ${cameraMode === 'ar' ? 'z-50 opacity-100 pointer-events-auto' : 'z-[-1] opacity-0 pointer-events-none'}`}
            >    
                {cameraMode === 'ar' && (
                    <ARGuidanceHUD 
                        status={overlapStatus} 
                        angleDelta={angleDelta}
                        captureCount={images.length}
                        latestImage={images.length > 0 ? images[images.length - 1] : undefined}
                        onCapture={handleARCapture} 
                        onExitAR={() => arManagerRef.current?.exitAR()} 
                        onOpenPreview={() => setViewImage(true)}
                    />
                )}
                {viewImage && images && images.length > 0 && cameraMode === 'ar' && (
                    <div className="absolute inset-0 place-self-center z-[60] w-[85%] h-[93%] rounded-xl overflow-hidden bg-white bg-opacity-90 flex flex-col items-center justify-center pointer-events-auto mt-4">
                        <div className="w-full pt-4 pb-4 bg-blue-lavender">
                            <h3 className="text-xl font-bold text-dark-blue text-center">Review images</h3>
                        </div>

                        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2 items-start w-full h-grow mb-auto pl-12 pr-12 pt-4 pb-4 overflow-y-scroll scrollbar-minimal" >
                            {images.map((file, index) => {
                                const imageUrl = URL.createObjectURL(file);
                                return (
                                    <img 
                                        key={index} 
                                        src={imageUrl} 
                                        alt={file.name}
                                        onLoad={() => URL.revokeObjectURL(imageUrl)}
                                    />
                                );
                            })}
                        </div>

                        <div className="flex gap-4 pt-4 pb-4 bg-light-blue w-full justify-center">
                            <button onClick={() => setViewImage(false)} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                                Close Preview
                            </button>
                            <button onClick={clearPreview} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                                Retake All
                            </button>
                            <button className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition" onClick={handleUploadSubmit}>
                                Keep / Upload
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="absolute top-0 z-12 w-full h-full">
                {/* <NavigationBar /> */}
                <div className="header flex justify-between w-full h-12 items-center bg-camera-bg">
                    <div className="pl-4 w-[25%]">
                        <button className="flex px-4 py-1 text-purple-gray hover:font-bold hover:text-light-white"
                        onClick={() => window.location.href = "/model-creation"}>
                            <ArrowLeftIcon className="w-4 mr-2" />
                            <p className="text-sm">Back</p>
                        </button>
                    </div>

                    <div className="flex w-[50%] snap-x overflow-auto">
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
                        <button onClick={async () => {
                                if (arSupported && arManagerRef.current) {
                                    await arManagerRef.current.startARSession();
                                };
                                setCameraMode('ar');
                            }} 
                            className={cameraMode === 'ar' ? 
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
                    
                    <div className="pr-8 w-[25%]">
                        <h4 className="text-xs md:text-base text-purple-gray font-barlow font-bold italic tracking-wider pl-8">
                            AR-EYES
                        </h4>
                    </div>
                </div>
            </div>

            <div className="h-dvh">
                {/* Main Camera Feed */}
                {showFlash && (
                    <div className="absolute inset-0 z-40 bg-white opacity-80 pointer-events-none transition-opacity duration-100" />
                )}

                <div className="relative grow bg-dark-blue w-full h-full items-center justify-center">
                    {hasCamera && isCameraOpened ? (
                        <>
                        {cameraMode === 'ar' ? (
                            <></>
                        ): (
                            <CameraNormalMode 
                            webcamRef={webcamRef} 
                            deviceId={deviceId}
                            baseConstraints={videoConstraints} 
                            cameraMode={cameraMode}
                            settings={cameraSettings}
                            onStreamReady = {handleStreamReady}
                            mediaError={handleCameraError} 
                            />
                        )}
                        
                        </>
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

                {cameraMode != 'ar' ? (
                    <div className="footbar absolute z-20 w-dvw h-20 bottom-0 bg-camera-bg bg-opacity-90 flex justify-between items-center gap-6 shadow-[0_-4px_6px_rgba(0,0,0,0.1)]">
                        <div className="w-full text-left m-4">
                            <button type="button" className="flex hover:bg-comfort-navy items-center"
                            onClick={() => setViewImage(true)}>
                                {images.length > 0 ? (
                                    <div className="w-12 h-12 mr-2 content-center" >
                                        <img src={URL.createObjectURL(images[0])} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-0.5 border-white shadow-2xl object-contain" />
                                    </div>
                                ): (
                                    <PhotoIcon className="w-6 mr-2" />
                                )}

                                <h3 className="font-light shrink-0 text-xs text-light-purple">{images.length} Images Taken</h3>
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
                                    Flip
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
                ): (
                    <p>a</p>
                    // <button type="button" className="flex hover:bg-comfort-navy items-center"
                    // onClick={() => setViewImage(true)}>
                    //     {images.length > 0 ? (
                    //         <div className="w-12 h-12 mr-2 content-center" >
                    //             <img src={URL.createObjectURL(images[0])} alt="Captured preview" className="max-w-full max-h-[70%] rounded-lg border-0.5 border-white shadow-2xl object-contain" />
                    //         </div>
                    //     ): (
                    //         <PhotoIcon className="w-6 mr-2" />
                    //     )}

                    //     <h3 className="font-light shrink-0 text-xs text-light-purple">{images.length} Images Taken</h3>
                    // </button>
                )}
            </div>

            {cameraMode === 'manual' && hasCamera && (
                <ManualCameraControlPanel 
                    settings={cameraSettings}
                    capabilities={capabilities}
                    onChange={(updatedSettings) => {
                        setCameraSettings(prev => ({...prev, ...updatedSettings}))
                    }}
                />
            )}

            {(cameraMode === 'preset-close' || cameraMode === 'preset-far') && hasCamera && (
                <PresetStatus mode={cameraMode} capabilities={capabilities} />
            )}

            {/* images Preview */}
            {viewImage && images && (
                <div className="absolute inset-0 place-self-center z-60 w-[85%] h-[93%] rounded-xl overflow-hidden bg-white bg-opacity-90 flex flex-col items-center justify-center">
                    <div className="w-full pt-4 pb-4 bg-blue-lavender">
                        <h3 className="text-xl font-bold text-dark-blue">Review images</h3>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2 items-start w-full h-grow mb-auto pl-12 pr-12 pt-4 pb-4 overflow-y-scroll scrollbar-minimal" >
                        {images.map((file, index) => {
                            const imageUrl = URL.createObjectURL(file);
                            
                            return (
                                <img 
                                    key={index} 
                                    src={imageUrl} 
                                    alt={file.name}
                                    onLoad={() => URL.revokeObjectURL(imageUrl)}
                                />
                            );
                        })}
                    </div>

                    <div className="flex gap-4 pt-4 pb-4 bg-light-blue w-full justify-center">
                        <button onClick={() => setViewImage(false)} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                            Close Preview
                        </button>
                        <button onClick={clearPreview} className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
                            Retake
                        </button>
                        <button className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition" onClick={handleUploadSubmit}>
                            Keep / Upload
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}