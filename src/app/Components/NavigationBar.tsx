import { UserIcon } from '@heroicons/react/24/solid'

export default function NavigationBar() {
    return (
        <>
        <div className="navigation flex w-full h-[6vh] bg-moody-blue text-black items-center justify-between">
            <div className="">
                <h4 className="text-lg text-light-white font-barlow font-bold italic tracking-wider pl-8">
                    AR-EYES
                </h4>
            </div>
            <div className="pr-8 gap-8 flex">
                <div className="pr-4 gap-4 flex">
                    <button className="bg-transparent text-sm text-light-white px-4 py-2 rounded-md hover:bg-soft-purple">
                        Home
                    </button>
                    <button className="bg-transparent text-sm text-light-white px-4 py-2 rounded-md hover:bg-soft-purple">
                        Models
                    </button>
                    <button className="bg-transparent text-sm text-light-white px-4 py-2 rounded-md hover:bg-soft-purple">
                        Scenes
                    </button>
                    <button className="bg-transparent text-sm text-light-white px-4 py-2 rounded-md hover:bg-soft-purple">
                        Help
                    </button>
                </div>
                <button className="bg-purple text-light-white px-2 rounded-full hover:bg-soft-purple">
                    <UserIcon className="h-6 w-6 m-0 p-0" />
                </button>
            </div>
        </div>
        </>
    )
}