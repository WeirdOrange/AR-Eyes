import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ProfileDropdown from './ProfileDropdown';
import { FiMenu, FiX } from 'react-icons/fi';
import { startTour } from './Tours/Tours';

export default function NavigationBar() {
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Helper function to highlight the active tab
    const isActive = (path: string) => location.pathname === path;

    // Helper to close the mobile menu when a link is clicked
    const handleLinkClick = () => setIsMobileMenuOpen(false);

    const openHelper = () => {
        startTour("onboarding", { force:true });
    }

    return (
        <nav className="w-full bg-moody-blue z-50 relative">
            <div className="flex w-full h-[6vh] min-h-12.5 items-center justify-between px-4 md:px-8">
                
                <div>
                    <Link to="/" className="text-sm md:text-base text-light-white font-barlow font-bold italic tracking-wider">
                        AR-EYES
                    </Link>
                </div>
                
                <div className="flex items-center gap-2 md:gap-4">
                    
                    {/* Desktop Navigation (Hidden on Mobile) */}
                    <div className="hidden md:flex items-center gap-1">
                        <Link to="/" className={`text-sm font-barlow rounded-md px-4 py-2 transition-colors ${
                            isActive('/') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue hover:font-bold'
                        }`}>
                            Home
                        </Link>
                        <Link to="/Model-Library" className={`text-sm font-barlow rounded-md px-4 py-2 transition-colors ${
                            isActive('/Model-Library') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue hover:font-bold'
                        }`}>
                            Models
                        </Link>
                        <Link to="/Scene-Library" className={`text-sm font-barlow rounded-md px-4 py-2 transition-colors ${
                            isActive('/Scene-Library') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue hover:font-bold'
                        }`}>
                            Scenes
                        </Link>
                        <button 
                            onClick={openHelper}
                            className={`text-sm font-barlow rounded-md px-4 py-2 transition-colors text-light-white hover:bg-blue hover:font-bold `}
                        >
                            Help
                        </button>
                    </div>

                    <div className="flex items-center gap-3 md:border-l md:border-white/20 md:pl-2">
                        <ProfileDropdown />
                        
                        <button 
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="md:hidden text-light-white p-1 focus:outline-none"
                        >
                            {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation Dropdown */}
            {isMobileMenuOpen && (
                <div className="md:hidden absolute top-[6vh] left-0 w-full bg-moody-blue border-t border-white/10 shadow-lg flex flex-col px-4 py-2 z-40">
                    <Link 
                        to="/" 
                        onClick={handleLinkClick}
                        className={`text-sm font-barlow rounded-md px-4 py-3 mb-1 transition-colors ${
                            isActive('/') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue'
                        }`}
                    >
                        Home
                    </Link>
                    <Link 
                        to="/Model-Library" 
                        onClick={handleLinkClick}
                        className={`text-sm font-barlow rounded-md px-4 py-3 mb-1 transition-colors ${
                            isActive('/Model-Library') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue'
                        }`}
                    >
                        Models
                    </Link>
                    <Link 
                        to="/Scene-Library" 
                        onClick={handleLinkClick}
                        className={`text-sm font-barlow rounded-md px-4 py-3 mb-1 transition-colors ${
                            isActive('/Scene-Library') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue'
                        }`}
                    >
                        Scenes
                    </Link>
                    <Link 
                        to="/Model-Creation" 
                        onClick={handleLinkClick}
                        className={`text-sm font-barlow rounded-md px-4 py-3 transition-colors ${
                            isActive('/Model-Creation') ? 'text-white font-bold bg-blue/20' : 'text-light-white hover:bg-blue'
                        }`}
                    >
                        Help
                    </Link>
                </div>
            )}
        </nav>
    );
}