import { FaInstagram, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { BiLogoGmail } from "react-icons/bi";
import { AiOutlineYoutube } from "react-icons/ai";
import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <div className="bg-dark-blue p-8 pt-12 text-left w-full h-full grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-10 lg:gap-4">
            
            {/* Brand Section */}
            <div className="flex flex-col items-start w-full md:col-span-2">
                <Link to="/" className="text-2xl font-barlow font-bold text-light-purple hover:opacity-80 transition-opacity">
                    AR-Eyes
                </Link>
                <p className="text-text text-xs mt-4 leading-relaxed max-w-sm">
                    End-to-end photogrammetry pipeline for professional AR and 3D scene creation. Explore the future of immersive experiences.
                </p>
                <div className="flex flex-row gap-5 mt-6">
                    <Link to="/https://www.linkedin.com/in/ivan-lai-52175826b/" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1"><AiOutlineYoutube className="text-text hover:text-white cursor-pointer transition-colors text-xl" /></Link>
                    <Link to="/https://www.linkedin.com/in/ivan-lai-52175826b/" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1"><FaInstagram className="text-text hover:text-white cursor-pointer transition-colors text-xl" /></Link>
                    <Link to="/https://www.linkedin.com/in/ivan-lai-52175826b/" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1"><FaXTwitter className="text-text hover:text-white cursor-pointer transition-colors text-xl" /></Link>
                    <Link to="/https://www.linkedin.com/in/ivan-lai-52175826b/" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1"><FaLinkedin className="text-text hover:text-white cursor-pointer transition-colors text-xl" /></Link>
                    <Link to="/https://www.linkedin.com/in/ivan-lai-52175826b/" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1"><BiLogoGmail className="text-text hover:text-white cursor-pointer transition-colors text-xl" /></Link>
                </div>
            </div>

            {/* Spacer */}
            <div className="hidden lg:block items-start w-full col-span-2"></div>

            {/* Products Section */}
            <div className="flex flex-col items-start w-full md:col-span-1">
                <p className="text-xl font-barlow text-purple-gray mb-2">Products</p>
                <Link to="/Model-Creation" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">3D Model Reconstruction</Link>
                <Link to="/Model-Library" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">3D Model Community</Link>
                <Link to="/Scene-Builder" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">Scenes Builder</Link>
                <Link to="/Scene-Library" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">AR Scene Community</Link>
            </div>

            {/* Find Us Section */}
            <div className="flex flex-col items-start w-full md:col-span-1">
                <p className="text-xl font-barlow text-purple-gray mb-2">Find Us!</p>
                <Link to="/about" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">About</Link>
                <Link to="/docs" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">Documentation</Link>
                <Link to="/privacy-policy" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">Privacy Policy</Link>
                <Link to="/terms-of-service" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">Terms of Service</Link>
                <Link to="/contact" className="text-text text-sm font-barlow mt-3 hover:text-white cursor-pointer transition-colors block w-full py-1">Contacts</Link>
            </div>

            {/* UPDATED: Acceptable Use / Anti-NCII Policy for Google Compliance */}
            <div className="col-span-full mt-8 p-4 bg-red-900/10 border border-red-500/20 rounded-lg">
                <p className="text-text text-xs text-center md:text-left leading-relaxed">
                    <strong>Acceptable Use Policy:</strong> AR Eyes strictly prohibits the upload, processing, or generation of explicit content, including AI-generated Non-Consensual Intimate Imagery (NCII). Any violation will result in immediate account termination and data deletion.
                </p>
            </div>

            {/* Copyright */}
            <div className="col-span-full mt-4 md:mt-6 pt-6 border-t border-white/10 md:border-none md:pt-0">
                <p className="text-text text-xs text-center md:text-left">
                    © {new Date().getFullYear()} AR-Eyes. All rights reserved.
                </p>
            </div>
            
        </div>
    )
}