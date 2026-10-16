import { motion, useScroll, useMotionValueEvent } from "motion/react"
import { useRef, useState, useLayoutEffect } from "react"

import { UserIcon } from '@heroicons/react/24/solid';
import Footer from "../Components/Footer";
import greekImage from "../assets/MesopotamiaStatue.jpg";
import waveMask from "../assets/wave.svg";
import libImage from '../assets/TempImages/Library.png'
import cameraImage from '../assets/TempImages/PhotogrammetryCamera.png'
import sceneImage from '../assets/TempImages/SceneBuilder.png'
import tempVideo from '../assets/TempImages/videoPlaceholder.mp4'
import ProfileDropdown from "../Components/ProfileDropdown";

export default function Home() {
    const { scrollY } = useScroll()
    const [hidden, setHidden] = useState(false);
    const imageRef = useRef<HTMLDivElement>(null);
    const [imageWidth, setImageWidth] = useState(0);
    const [imageHeight, setImageHeight] = useState(0);

    useLayoutEffect(() => {
        if (imageRef.current) {
            const { width, height } = imageRef.current.getBoundingClientRect();
            setImageWidth(width);
            setImageHeight(height);
        }
    }, []);

    useMotionValueEvent(scrollY, "change", (current) => {
        const previous = scrollY.getPrevious() ?? 0
        if (current > previous && current > 80) {
            setHidden(true)
        } else {
            setHidden(false)
        }
    });

    return (
        <div className="h-auto overflow-auto">
            <motion.header
                className="fixed top-0 left-0 right-0 pt-4 z-100 backdrop-blur-md"
                animate={{
                    y: hidden ? -140 : 0,
                    opacity: hidden ? 0 : 1,
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
            >
                <div className="w-full flex items-center justify-between pl-4 pr-4 pb-2">
                    <div className="flex items-center text-light-white">
                    </div>
                    <button className="bg-transparent text-sm md:text-md text-light-white font-barlow rounded-md w-full py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/"}>
                        Home
                    </button>
                    <button className="bg-transparent text-sm md:text-md text-light-white font-barlow rounded-md w-full py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Library"}>
                        Models
                    </button>
                    <button className="bg-transparent text-sm md:text-md  text-light-white font-barlow rounded-md w-full py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Scene-Library"}>
                        Scenes
                    </button>
                    <button className="bg-transparent text-sm md:text-md  text-light-white font-barlow rounded-md w-full py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Creation"}>
                        Help
                    </button>
                    {/* <button className="bg-purple text-light-white w-full py-2 rounded-full justify-items-center hover:bg-dark-purple"
                        onClick={() => window.location.href = "/Auth"}>
                        <UserIcon className="h-6 w-6 m-0 p-0" />
                    </button> */}
                    <div className="flex items-center w-full justify-end">
                        <ProfileDropdown />
                    </div>
                </div>
            </motion.header>

            <div className="h-auto bg-light-white">
                <div className="h-[140vh] w-full relative content-center items-center text-center text-black overflow-hidden">
                    <motion.div
                        className={`absolute top-0 left-0 w-full h-full overflow-hidden inset-0`}
                        ref={imageRef}
                        animate={{
                            x: hidden ? -(imageWidth*0.1) : 0,
                            width: hidden ? imageWidth*1.2 : imageWidth,
                            height: hidden ? imageHeight*1.2 : imageHeight,
                        }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}>
                        <div className="absolute w-full h-full backdrop-blur-xs bg-moody-blue-partial-transparent-bg" />
                        <img src={greekImage} alt="Greek Image" className="object-cover w-full h-full" />
                    </motion.div>
                    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center w-2/3">
                        <h1 className="text-5xl md:text-7xl font-serif font-bold italic text-white mb-4 mt-8">
                            AR EYES
                        </h1>
                        <p className="text-xl md:text-2xl font-barlow text-white">
                            A personal library for things too heavy to carry around just to check if it fits the aesthetics of the room
                        </p>
                    </div>
                </div>

                <div className="w-full h-full bg-transparent flex flex-col justify-center items-center text-center">
                    <section className="relative w-full pb-20 -mt-100 bg-linear-to-b from-transparent from-25% to-soft-purple to-65%">
                        <div className="absolute top-0 left-0 w-full overflow-hidden leading-0 z-0 pointer-events-none">
                            <img 
                            src={waveMask} 
                            alt="wave border" 
                            className="w-full h-auto block"
                            />
                        </div>
                        
                        <div className="relative grid grid-cols-2 w-full ">
                            <div className="relative z-10 max-w-xl grid grid-cols-1 px-8 ml-8">
                                <div className="w-full h-8 bg-gray-900 flex items-center px-4 gap-2 rounded-tl-xl rounded-tr-xl">
                                    <div className="w-3 h-3 rounded-full bg-gray-700"></div>
                                    <div className="w-full h-3 rounded-full bg-gray-800"></div>
                                    <div className="w-3 h-3 rounded-full bg-gray-700"></div>
                                    <div className="w-3 h-3 rounded-full bg-gray-700"></div>
                                </div>
                                <div className="relative h-full text-white/50 italic">
                                    <video 
                                        src={tempVideo}
                                        autoPlay loop controls muted
                                        width="100%"
                                        height="100%"
                                        className="rounded-bl-xl rounded-br-xl object-cover"
                                        poster="https://placeholder.com"
                                    >
                                        Your browser does not support the video tag.
                                    </video>
                                </div>
                            </div>

                            
                            <div className="text-center flex flex-col justify-center px-8 md:px-16 pb-12 md:pb-0">
                                <h2 className="text-4xl md:text-5xl font-serif font-bold text-right text-black mb-4">
                                    Scan and Digitalize
                                </h2>
                                <p className="text-text text-right text-lg md:text-xl">
                                    Your Favorite Items into a 3D Model
                                </p>
                            </div>
                        </div>
                    
                    </section>
                </div>

                <section className="w-full bg-light-white py-24 px-6 md:px-12 mt-12 pb-32">
                    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                        <div className="md:col-span-3 flex flex-col h-full">
                            <div className="rounded-3xl overflow-hidden flex flex-col items-center text-right pb-8 h-full shadow-sm">
                                {/* Camera UI Placeholder */}
                                <div className="w-full aspect-4/5 bg-green-800 relative mb-6 rounded-b-3xl overflow-hidden">
                                    <div>
                                        <img src={cameraImage} alt="Camera" className="w-full h-full object-cover object-center -mt-64" />
                                    </div>
                                </div>
                                <h3 className="w-full text-xl font-bold text-text italic text-right pr-6 mb-3">Take Pictures</h3>
                                <p className="text-right text-gray-500 text-xs px-6 leading-relaxed">
                                    Utilize Photogrammetry Technologies to create Stunning High-Quality Models now
                                </p>
                            </div>
                        </div>

                        <div className="md:col-span-5 flex flex-col gap-6 h-full">
                            {/* Top Stack Image (Segmentation map) */}
                            <div className=" rounded-2xl shadow-sm h-56 w-full relative overflow-hidden">
                            
                                <div className="">
                                    <img src={sceneImage} alt="Library" className="w-full h-full object-cover object-center -mt-6" />
                                </div>
                                <div className="absolute bottom-3 right-3 bg-purple-500 text-white text-[10px] px-3 py-1 rounded-full">
                                    Building Scenes
                                </div>
                            </div>
                            
                            {/* Bottom Stack Image (Gallery) */}
                            <div className="bg-gray-100 rounded-2xl shadow-sm h-[60%] w-full relative overflow-hidden border border-gray-200 p-2 grid grid-cols-3 gap-2">
                                
                                    <div key={9} className="bg-gray-300 rounded-lg w-full h-full relative overflow-hidden">
                                        <img src={libImage} alt="Library" className="w-full h-full object-cover object-center -mt-6" />
                                    </div>

                                {/* Generating fake gallery squares */}
                                {[...Array(8)].map((_, i) => (
                                    <div key={i} className="bg-gray-300 rounded-lg w-full h-full">
                                        <img src={sceneImage} alt="Scene Builder" className="object-cover object-center" />
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="md:col-span-4 flex flex-col h-full pl-0 md:pl-4">
                            {/* Header Text */}
                            <div className="mb-6 pt-4 w-full">
                                <h3 className="text-2xl md:text-3xl font-bold text-text text-right italic mb-3">Build Your Custom Scenes</h3>
                                <p className="w-full text-text text-sm leading-relaxed text-right">
                                    Utilize Photogrammetry Technologies to create Stunning High-Quality Models now
                                </p>
                            </div>
                            
                            {/* Large 3D Editor Image */}
                            <div className="bg-[#7983c2] rounded-3xl shadow-md grow w-full relative overflow-hidden">
                                {/* Fake 3D grid background pattern */}
                                <div className="absolute inset-0 opacity-20" 
                                    style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}>
                                </div>
                                {/* Fake 3D Object */}
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-orange-400/80 skew-y-12 shadow-2xl rounded-md border-4 border-orange-200"></div>
                            </div>
                        </div>

                    </div>
                </section>

            </div>

            <Footer />
        </div>
    )
}
