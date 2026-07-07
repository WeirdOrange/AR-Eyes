'use client'
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/temp2.png'

const tempData = [
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
];

export default function ModelLibraryPage() {

    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-8 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div>
                    <h1 className="text-4xl font-bold font-barlow text-dark-black">Model Creation</h1>
                    <p className="text-xl text-dark-black">Create and manage your 3D models here.</p>
                </div>


                <div className="pt-4 w-full h-full text-left">
                    <h2 className="text-xl font-barlow text-dark-black">Your Models</h2>
                    
                    <div className="pt-4 max-w-7xl grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        <div className="flex items-center justify-center w-full aspect-[4/3] bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors">
                            <div className="text-center text-dark-purple font-bold text-xl leading-tight">
                                Create<br/>New
                            </div>
                        </div>

                        {tempData.map((item, index) => (
                            <>
                            {/* {index < 4 && (
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            )} */}
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            </>
                        ))}
                        
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}