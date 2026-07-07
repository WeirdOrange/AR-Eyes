
interface LibraryContainersProps {
    name: string,
    imageSrc: string,
    ref: string | null,
}

export default function LibraryContainers({ name, imageSrc, ref }: LibraryContainersProps) {
    function handleClick() {
        try {
            if (ref) {
                window.location.href = `/${ref}`;
            }
        } catch (error) {
            console.log(`Clicked on ${name} with ref: ${ref} but navigation failed. Error: ${error}`);
        }
    }

    return (
        <div className="relative w-full aspect-[4/3] rounded-2xl bg-blue-lavender border-blue-periwinkle border-4 overflow-hidden
        cursor-pointer shadow-sm transition-transform hover:scale-[1.02]" onClick={handleClick}>
            <div className="w-full h-full relative">
                <img src={imageSrc} alt={name} className='w-full h-full object-cover'/>
            </div>
            <div className="absolute bottom-0 left-0 w-full h-[30%] bg-container-partial-transparent-bg px-4 flex flex-col justify-center">
                <h3 className="text-gray-800 text-sm font-semibold">{name}</h3>
                
                {/* Assuming you want to pass the date in as a prop based on the image */}
                <p className="text-gray-400 text-[10px] mt-0.5">Created on: {name}</p>

                {/* The dark blue circle seen on some of the active cards */}
                
                <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#5A639C] rounded-full shadow-inner" />
                
            </div>
        </div>
    )
}