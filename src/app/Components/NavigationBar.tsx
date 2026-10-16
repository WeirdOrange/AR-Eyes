import { UserIcon } from '@heroicons/react/24/solid';
import ProfileDropdown from './ProfileDropdown';

export default function NavigationBar() {
    return (
        <>
        <div className="navigation flex w-full h-[6vh] bg-moody-blue text-black items-center justify-between">
            <div className="">
                <h4 className="text-sm md:text-base text-light-white font-barlow font-bold italic tracking-wider pl-8">
                    AR-EYES
                </h4>
            </div>
            <div className="pr-4 gap-4 md:pr-8 md:gap-8 flex">
                <div className="md:pr-4 gap-1 flex">
                    <button className="bg-transparent text-xs md:text-sm text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/"}>
                        Home
                    </button>
                    <button className="bg-transparent text-xs md:text-sm text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Library"}>
                        Models
                    </button>
                    <button className="bg-transparent text-xs md:text-sm  text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Scene-Library"}>
                        Scenes
                    </button>
                    <button className="bg-transparent text-xs md:text-sm  text-light-white font-barlow rounded-md px-1 py-2 md:px-4 hover:bg-blue hover:font-bold"
                    onClick={() => window.location.href = "/Model-Creation"}>
                        Help
                    </button>
                    <div className="flex items-center w-[10vw] justify-end">
                        <ProfileDropdown />
                    </div>
                </div>
                {/* <button className="bg-purple text-light-white px-2 rounded-full hover:bg-dark-purple"
                    onClick={() => window.location.href = "/Auth"}>
                    <UserIcon className="h-6 w-6 m-0 p-0" />
                </button> */}
            </div>
        </div>
        </>
    )
}