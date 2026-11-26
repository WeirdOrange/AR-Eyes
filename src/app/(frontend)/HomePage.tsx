import { motion, useScroll, useMotionValueEvent } from "motion/react"
import { useRef, useState, useLayoutEffect } from "react"
import { Link, useLocation } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi"; 

import Footer from "../Components/Footer";
import greekImage from "../assets/MesopotamiaStatue.jpg";
import libImage from '../assets/TempImages/Library.png'
import cameraImage from '../assets/TempImages/PhotogrammetryCamera.png'
import sceneImage from '../assets/TempImages/SceneBuilder.png'
import tempVideo from '../assets/TempImages/videoPlaceholder.mp4'
import ProfileDropdown from "../Components/ProfileDropdown";
import HeroSlider from "../Components/HeroSlider";
import { startTour } from "../Components/Tours/Tours";

export default function Home() {
    const { scrollY } = useScroll()
    const location = useLocation();
    
    // Animation States
    const [hidden, setHidden] = useState(false);
    const imageRef = useRef<HTMLDivElement>(null);
    const [imageWidth, setImageWidth] = useState(0);
    const [imageHeight, setImageHeight] = useState(0);

    // Mobile Menu State
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
            setIsMobileMenuOpen(false) 
        } else {
            setHidden(false)
        }
    });

    const isActive = (path: string) => location.pathname === path;
    const handleLinkClick = () => setIsMobileMenuOpen(false);

    const openHelper = () => {
        startTour("onboarding", { force:true });
    }
    
    return (
        <div className="h-auto overflow-x-hidden bg-light-white">
            <motion.header
                className="fixed top-0 left-0 right-0 pt-4 z-100 backdrop-blur-md bg-black/10"
                animate={{
                    y: hidden ? -140 : 0,
                    opacity: hidden ? 0 : 1,
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
            >
                <div className="w-full flex items-center justify-between px-4 md:px-8 pb-2">
                    
                    <div>
                        <Link to="/" className="text-light-white font-barlow font-bold italic tracking-wider text-lg md:text-xl">
                            AR-EYES
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <div className="hidden ml-auto md:flex items-center gap-2 lg:gap-4">
                        <Link to="/" className={`text-sm text-light-white font-barlow rounded-md py-2 px-4 transition-colors ${isActive('/') ? 'font-bold bg-white/20' : 'hover:bg-blue hover:font-bold'}`}>
                            Home
                        </Link>
                        <Link to="/Model-Library" className={`text-sm text-light-white font-barlow rounded-md py-2 px-4 transition-colors ${isActive('/Model-Library') ? 'font-bold bg-white/20' : 'hover:bg-blue hover:font-bold'}`}>
                            Models
                        </Link>
                        <Link to="/Scene-Library" className={`text-sm text-light-white font-barlow rounded-md py-2 px-4 transition-colors ${isActive('/Scene-Library') ? 'font-bold bg-white/20' : 'hover:bg-blue hover:font-bold'}`}>
                            Scenes
                        </Link>
                        
                        <button 
                            onClick={openHelper}
                            className={`text-sm font-barlow rounded-md px-4 py-2 transition-colors text-light-white hover:bg-blue hover:font-bold `}
                        >
                            Help
                        </button>
                    </div>

                    {/* Profile & Mobile Toggle */}
                    <div className="flex items-center gap-3">
                        <div className="md:border-l md:border-white/20 md:pl-4">
                            <ProfileDropdown />
                        </div>
                        <button 
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="md:hidden text-white p-1 focus:outline-none"
                        >
                            {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {isMobileMenuOpen && (
                    <div className="md:hidden w-full bg-moody-blue/95 backdrop-blur-lg border-t border-white/10 flex flex-col px-4 py-4 shadow-xl">
                        <Link to="/" onClick={handleLinkClick} className="text-white py-3 border-b border-white/10">Home</Link>
                        <Link to="/Model-Library" onClick={handleLinkClick} className="text-white py-3 border-b border-white/10">Models</Link>
                        <Link to="/Scene-Library" onClick={handleLinkClick} className="text-white py-3 border-b border-white/10">Scenes</Link>
                        <Link to="/Model-Creation" onClick={handleLinkClick} className="text-white py-3">Help</Link>
                    </div>
                )}
            </motion.header>

            <div className="h-auto bg-light-white">
                
                <HeroSlider />

                <div className="h-screen md:h-[140vh] w-full relative flex flex-col items-center justify-center text-center text-black overflow-hidden z-0">
                    <motion.div
                        className="absolute top-0 left-0 w-full h-full overflow-hidden inset-0"
                        ref={imageRef}
                        animate={{
                            x: hidden ? -(imageWidth*0.08) : 0, 
                            width: hidden ? imageWidth*1.15 : imageWidth, 
                            height: hidden ? imageHeight*1.15 : imageHeight,
                        }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}>
                        <div className="absolute w-full h-full backdrop-blur-xs bg-moody-blue-partial-transparent-bg z-10" />
                        <img src={greekImage} alt="Greek Image" className="object-cover w-full h-full" />
                    </motion.div>
                    
                    <div className="relative z-20 px-6 w-full max-w-4xl mx-auto -mt-60">
                        <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold italic text-white mb-4 md:mb-6 drop-shadow-lg leading-tight">
                            AR EYES:
                        </h1>
                        <p className="text-lg md:text-2xl font-barlow text-white drop-shadow-md">
                            A photogrammetry tool that converts your photo batches into 3D models and <br /> Augmented Reality tools to help bringing out the pictures inside your head.
                        </p>
                    </div>
                </div>

                <div className="w-full bg-transparent flex flex-col justify-center items-center text-center">
                    <section className="relative w-full pb-12 md:pb-20 -mt-24 md:-mt-48 lg:-mt-72 xl:-mt-96 bg-linear-to-b from-transparent from-10% md:from-25% to-soft-purple to-65%">
                        <div className="absolute -top-105 md:-top-20 -left-115 w-600 md:left-0 md:w-700 overflow-hidden leading-0 pointer-events-none">
                            <svg
                                className={`w-full block h-[70vh]`}
                                viewBox="0 0 1440 320"
                                preserveAspectRatio="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    fill='#F8F9FA'
                                    fillOpacity="1"
                                    d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                                ></path>
                            </svg>
                        </div>
                        
                        <div className="relative grid grid-cols-1 md:grid-cols-2 w-full gap-4 md:gap-0 -mt-20 md:pt-32">
                            
                            <div className="relative z-10 max-w-xl w-full px-4 md:px-8 mx-auto md:ml-8 lg:ml-16 order-2 md:order-1">
                                <div className="w-full h-6 md:h-8 bg-gray-900 flex items-center px-3 md:px-4 gap-2 rounded-tl-xl rounded-tr-xl">
                                    <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-gray-700"></div>
                                    <div className="w-full h-2 md:h-3 rounded-full bg-gray-800"></div>
                                    <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-gray-700"></div>
                                    <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-gray-700"></div>
                                </div>
                                <div className="relative w-full aspect-video md:aspect-auto md:h-75 lg:h-100 text-white/50 italic bg-black rounded-bl-xl rounded-br-xl overflow-hidden shadow-2xl">
                                    <video 
                                        src={tempVideo}
                                        autoPlay loop controls muted
                                        className="w-full h-full object-cover"
                                        poster="https://placeholder.com"
                                    >
                                        Your browser does not support the video tag.
                                    </video>
                                </div>
                            </div>

                            <div className="text-right md:text-right flex flex-col justify-center px-6 md:px-16 order-1 md:order-2">
                                <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-black mb-2 md:mb-4">
                                    Scan and Digitalize
                                </h2>
                                <p className="text-text text-base md:text-lg lg:text-xl">
                                    Your Favorite Items into a 3D Model
                                </p>
                            </div>
                        </div>
                    </section>
                </div>

                <section className="w-full bg-light-white py-12 md:py-24 px-4 md:px-12 pb-20 md:pb-32">
                    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
                    
                        {/* Camera Block */}
                        <div className="md:col-span-3 flex flex-col h-full order-3 md:order-1">
                            <div className="rounded-3xl overflow-hidden flex flex-col items-center md:text-right pb-6 md:pb-8 h-full shadow-sm bg-white border border-gray-100">
                                <div className="w-full aspect-square md:aspect-4/5 bg-green-800 relative mb-4 md:mb-6 rounded-b-3xl overflow-hidden">
                                    <img src={cameraImage} alt="Camera" className="w-full h-full object-cover object-center" />
                                </div>
                                <h3 className="w-full text-lg md:text-xl font-bold text-text italic text-center md:text-right px-4 md:pr-6 mb-2">Take Pictures</h3>
                                <p className="text-center md:text-right text-gray-500 text-xs px-4 md:px-6 leading-relaxed">
                                    Utilize Photogrammetry Technologies to create Stunning High-Quality Models now
                                </p>
                            </div>
                        </div>

                        <div className="md:col-span-5 flex flex-col gap-4 md:gap-6 h-full order-1 md:order-2">
                            <div className="rounded-2xl shadow-sm h-48 md:h-56 w-full relative overflow-hidden">
                                <img src={sceneImage} alt="Library" className="w-full h-full object-cover object-center" />
                                <div className="absolute bottom-3 right-3 bg-purple-500 text-white text-[10px] px-3 py-1 rounded-full font-medium shadow-sm">
                                    Building Scenes
                                </div>
                            </div>
                            
                            <div className="bg-gray-100 rounded-2xl shadow-sm min-h-[250px] md:h-full w-full relative overflow-hidden border border-gray-200 p-2 grid grid-cols-3 gap-2">
                                <div key={9} className="bg-gray-300 rounded-lg w-full aspect-square md:aspect-auto md:h-full relative overflow-hidden">
                                    <img src={libImage} alt="Library" className="w-full h-full object-cover object-center" />
                                </div>
                                {[...Array(8)].map((_, i) => (
                                    <div key={i} className="bg-gray-300 rounded-lg w-full aspect-square md:aspect-auto md:h-full overflow-hidden">
                                        <img src={sceneImage} alt="Scene Builder" className="w-full h-full object-cover object-center" />
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="md:col-span-4 flex flex-col h-full order-2 md:order-3">
                            <div className="mb-4 md:mb-6 pt-0 md:pt-4 w-full text-center md:text-right">
                                <h3 className="text-2xl md:text-3xl font-bold text-text italic mb-2 md:mb-3">Build Your Custom Scenes</h3>
                                <p className="w-full text-text text-sm leading-relaxed px-4 md:px-0">
                                    A platform for you to build intricate scenes specialized for your rooms
                                </p>
                            </div>
                            
                            <div className="bg-[#7983c2] rounded-3xl shadow-md h-64 md:h-auto md:grow w-full relative overflow-hidden">
                                <div className="absolute inset-0 opacity-20" 
                                    style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}>
                                </div>
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 md:w-32 md:h-32 bg-orange-400/80 skew-y-12 shadow-2xl rounded-md border-4 border-orange-200"></div>
                            </div>
                        </div>

                    </div>
                </section>
                
                {/* <div className="relative z-30 w-full max-w-4xl mx-auto px-6 mt-8 md:-mt-20 mb-12">
                    <div className="bg-red-50 border-l-4 border-red-600 p-6 rounded-r-lg shadow-md text-left">
                        <h3 className="text-red-800 font-bold text-lg mb-2 font-barlow">Acceptable Use & Compliance Policy</h3>
                        <p className="text-red-900 text-sm mb-3 font-barlow leading-relaxed">
                            <strong>Anti-NCII Policy:</strong> AR Eyes strictly prohibits the upload, processing, or generation of explicit content, including AI-generated Non-Consensual Intimate Imagery (NCII). Any violation will result in immediate account termination and data deletion.
                        </p>
                        <p className="text-red-900 text-sm font-barlow leading-relaxed">
                            <strong>Google API Usage:</strong> AR Eyes uses Google APIs strictly for secure user authentication (OAuth). We do not use Google APIs for image processing, generative AI, or 3D reconstruction.
                        </p>
                    </div>
                </div> */}

            </div>
            <Footer />
        </div>
    )
}