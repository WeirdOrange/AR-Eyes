import { FaInstagram, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { BiLogoGmail } from "react-icons/bi";
import { AiOutlineYoutube } from "react-icons/ai";

export default function Footer() {
    return (
        <div className="bg-dark-blue p-8 pt-12 text-left w-full h-full grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-10 lg:gap-4">
            
            <div className="flex flex-col items-start w-full md:col-span-2">
                <p className="text-2xl font-barlow font-bold text-light-purple">AR-Eyes</p>
                <p className="text-text text-xs mt-4 leading-relaxed max-w-sm">
                    End-to-end photogrammetry pipeline for professional AR and 3D scene creation. Explore the future of immersive experiences.
                </p>
                <div className="flex flex-row gap-5 mt-6">
                    <AiOutlineYoutube className="text-text hover:text-white cursor-pointer transition-colors text-xl" />
                    <FaInstagram className="text-text hover:text-white cursor-pointer transition-colors text-xl" />
                    <FaXTwitter className="text-text hover:text-white cursor-pointer transition-colors text-xl" />
                    <FaLinkedin className="text-text hover:text-white cursor-pointer transition-colors text-xl" />
                    <BiLogoGmail className="text-text hover:text-white cursor-pointer transition-colors text-xl" />
                </div>
            </div>

            <div className="hidden lg:block items-start w-full col-span-2"></div>

            <div className="flex flex-col items-start w-full md:col-span-1">
                <p className="text-xl font-barlow text-purple-gray mb-2">Products</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">3D Model Reconstruction</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">3D Model Community</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">Scenes Builder</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">AR Scene Community</p>
            </div>

            <div className="flex flex-col items-start w-full md:col-span-1">
                <p className="text-xl font-barlow text-purple-gray mb-2">Find Us!</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">About</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">Documentation</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">Privacy Policy</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">Terms of Service</p>
                <p className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors">Contacts</p>
            </div>

            <div className="col-span-full mt-4 md:mt-12 lg:mt-24 pt-6 border-t border-white/10 md:border-none md:pt-0">
                <p className="text-text text-xs text-center md:text-left">
                    © {new Date().getFullYear()} AR-Eyes. All rights reserved.
                </p>
            </div>
        </div>
    )
}