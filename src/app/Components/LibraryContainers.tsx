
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
        <div className="relative w-40 min-h-48 rounded-2xl bg-blue-lavender border-blue-periwinkle border-4 overflow-hidden
        cursor-pointer" onClick={handleClick}>
            <div className="w-full h-full relative">
                <img src={imageSrc} alt={name} className='w-full h-full object-cover'/>
            </div>
            <div className="z-2 w-full h-16 bg-container-partial-transparent-bg relative left-0 bottom-16">
                {name}
            </div>
        </div>
    )
}