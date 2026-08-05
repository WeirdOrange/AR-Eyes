'use client'
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers"

import tempImage from '../assets/TempImages/tempImage.png'

export default function SceneLibraryPage() {
    return (
        <>
        <div className="navigation flex w-full h-[6vh] bg-light-white text-white items-center justify-center">
            <NavigationBar />
        </div>

        <div className="sceneLibraryContents flex-col  min-h-screen w-full flex">
            <div className="RecentlyUsed flex flex-col items-start pl-24 pt-4 w-full h-[40%] bg-titan-white text-text">
                <div>
                    <h2 className="sticky top-0 left-0 text-l ml-4 mb-4 text-text">Recently Used Scenes</h2>
                </div>
                <div className="max-h-60">
                    <div className="snap-x snap-proximity flex gap-4 max-h-full overflow-x-auto overflow-y-hidden">
                        
                        <div className="relative w-40 min-h-48 rounded-2xl bg-titan-white border-blue-periwinkle border-8 overflow-hidden">
                            <div className="w-full h-full relative p-12 justify-center items-center flex" onClick={() => window.location.href = "/model-library"}>
                                <p className='font-bold text-text'>Create New Model</p>
                            </div>
                        </div>

                        <LibraryContainers name="Model A" imageSrc={tempImage} ref={"load-scene-builder"} />
                        <LibraryContainers name="Model B" imageSrc={tempImage} ref={"model-b"} />
                    </div>
                </div>
            </div>

            <div className="modelLists flex flex-col items-start pl-24 pt-4 grow-3 w-full bg-light-white text-gray-800">
                <div>
                    <h2 className="text-l font-regular ml-4 mb-4">All Models</h2>
                </div>
                <div>
                    <div className="snap-x snap-proximity flex gap-4 overflow-x-auto">
                        <LibraryContainers name="Model A" imageSrc={tempImage} ref={"load-scene-builder"} />
                        <LibraryContainers name="Model B" imageSrc={tempImage} ref={"model-b"} />
                        <LibraryContainers name="Model C" imageSrc={tempImage} ref={"model-c"} />
                        <LibraryContainers name="Model D" imageSrc={tempImage} ref={"model-d"} />
                        <LibraryContainers name="Model E" imageSrc={tempImage} ref={"model-e"} />
                    </div>
                </div>
            </div>
        </div>
        </>
    )
}