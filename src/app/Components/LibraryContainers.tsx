
interface LibraryContainersProps {
    name: string,
    last_modified: string,
    avatar: string;
    imageSrc: string,
    ref: string | null,
}

export default function LibraryContainers({ name, last_modified, avatar, imageSrc, ref }: LibraryContainersProps) {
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
        <div className="relative w-full aspect-4/3 rounded-2xl bg-titan-white border-blue-periwinkle border-4 overflow-hidden
        cursor-pointer shadow-sm transition-transform hover:scale-[1.02]" onClick={handleClick}>
            <div className="w-full h-full relative bg-titan-white">
                <img src={imageSrc} alt={name} className='w-full h-full object-cover'/>
            </div>
            <div className="absolute bottom-0 left-0 w-full h-[30%] bg-container-partial-transparent-bg px-4 flex flex-col justify-center">
                <h3 className="text-titan-white text-sm font-semibold truncate">{name}</h3>
                
                <p className="text-gray-400 text-[10px] mt-0.5">Last Modified: {last_modified}</p>
                
                {/* <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#5A639C] rounded-full shadow-inner" /> */}
                <span className="absolute right-4 top-1/2 -translate-y-1/2 size-8 shrink-0 rounded-full bg-trendy-blue grid place-content-center text-sm shadow-inner">
                    {avatar.slice(0, 1).toUpperCase()}
                </span>
            </div>
        </div>
    )
}