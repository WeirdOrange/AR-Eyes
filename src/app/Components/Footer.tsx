import { FaInstagram, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { BiLogoGmail } from "react-icons/bi";
import { AiOutlineYoutube } from "react-icons/ai";

export default function Footer() {
    return (
            <div className="bg-dark-blue p-8 pt-12 text-left w-full h-full grid grid-cols-6 gap-4">
                <div className="items-start w-full col-span-2">
                    <p className="text-2xl font-barlow font-bold text-light-purple">AR-Eyes</p>
                    <p className="text-text text-xs mt-4">End-to-end photogrammetry pipeline for professional AR and 3D scene creation. Explore the future of immersive experiences.</p>
                    <div className="flex flex-row gap-4 mt-8">
                        <AiOutlineYoutube className="text-text" />
                        <FaInstagram className="text-text" />
                        <FaXTwitter className="text-text" />
                        <FaLinkedin className="text-text" />
                        <BiLogoGmail className="text-text" />
                    </div>
                </div>
                <div className="items-start w-full col-span-2"></div>
                <div className="items-end w-full">
                    <p className="text-xl font-barlow text-purple-gray">Products</p>
                    <p className="text-text text-sm font-barlow mt-2">3D Model Reconstruction</p>
                    <p className="text-text text-sm font-barlow mt-2">3D Model Community</p>
                    <p className="text-text text-sm font-barlow mt-2">Scenes Builder</p>
                    <p className="text-text text-sm font-barlow mt-2">AR Scene Community</p>
                </div>
                <div className="items-end w-full">
                    <p className="text-xl font-barlow text-purple-gray">Find Us!</p>
                    <p className="text-text text-sm font-barlow mt-2">About</p>
                    <p className="text-text text-sm font-barlow mt-2">Documentation</p>
                    <p className="text-text text-sm font-barlow mt-2">Privacy Policy</p>
                    <p className="text-text text-sm font-barlow mt-2">Terms of Service</p>
                    <p className="text-text text-sm font-barlow mt-2">Contacts</p>
                </div>
                <p className="text-text text-xs mt-24 col-span-5 text-left">© 2024 AR-Eyes. All rights reserved.</p>
            </div>
    )
}