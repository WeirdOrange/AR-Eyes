import { UserIcon } from '@heroicons/react/24/solid';
import { useState } from 'react';

export default function ShortNavBar() {
    const [isNavHover, setisNavHover] = useState(false);
    const toggleHover = () => {
        if (isNavHover) {
            setisNavHover(false);
        } else {
            setisNavHover(true);
        }
    };

    return (
        <>
        <div className={`navigation absolute place-self-center top-0 z-100 flex bg-moody-blue text-black items-center justify-between justify-self-center rounded-bl-2xl rounded-br-2xl ${isNavHover ? "h-[6vh]": "opacity-50 h-[4vh]"}`} onMouseEnter={toggleHover} onMouseLeave={toggleHover}>
            <div className="pr-2">
                <h4 className="text-sm md:text-base text-light-white font-barlow font-bold italic tracking-wider pl-4">
                    AR-EYES
                </h4>
            </div>
            <div className="gap-2 pl-2 pr-2 md:pr-4 flex">
                <div className={isNavHover ? "flex": "hidden"}>
                    <button className="bg-transparent text-xs md:text-xs text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/"}>
                        Home
                    </button>
                    <button className="bg-transparent text-xs md:text-xs text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Library"}>
                        Models
                    </button>
                    <button className="bg-transparent text-xs md:text-xs  text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Scene-Library"}>
                        Scenes
                    </button>
                    <button className="bg-transparent text-xs md:text-xs  text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Creation"}>
                        Help
                    </button>
                </div>
                <button className="bg-purple text-light-white px-2 rounded-full hover:bg-dark-purple"
                    onClick={() => window.location.href = "/Auth"}>
                    <UserIcon className="h-6 w-6 m-0 p-0" />
                </button>
            </div>
        </div>
        </>
    )
}