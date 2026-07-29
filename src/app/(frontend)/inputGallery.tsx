'use client'
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";
import ShortNavBar from "../Components/ShortNavBar.tsx"

import { useEffect, useState } from "react";
import { Rnd } from "react-rnd";
import ImageEditing from "../Components/ModelComponents/ImageEditing.tsx";

//TEMPORARY DATA
const context = import.meta.glob('../assets/*.{png,jpg,jpeg,svg}',{eager:true})
const imageDataset = Object.entries(context).map(([path,module], index) => {
    const idNo = index + 1;
    return{
        id: idNo.toString(),
        name: path.split('/').pop(),
        url: module.default,
        edits: { normalize: false, clahe: false, sharpenAmount: 0 }
        
    }
})

export default function InputGallery() {
    const [isPropOpen, setIsPropOpen] = useState(false);
    const togglePropDrawer = () => {
        setIsPropOpen(!isPropOpen);
    };
    
    const [active, setActive] = useState<string>("gallery");
    const focusWindow = (windowName:string) => {
        setActive(windowName);
    };

    const getZIndex = (windowName:string) => (active === windowName ? 50 : 0);
    const [startY, setStartY] = useState<number>(0);

    useEffect(() => {
        const setInitialPosition = () => {
            const screenHeight = window.innerHeight;
            setStartY(screenHeight * 0.8);
        };
        setInitialPosition();
    }, []);
    console.log(imageDataset)
    
    return (
        <div className="relative bg-light-white w-full h-screen items-center justify-center overflow-hidden">
            <ShortNavBar />
            {startY !== 0 && (
                <Rnd
                    default={{ x: 0, y: startY, width: "100%", height: "20vh" }}
                    bounds="parent"
                    dragHandleClassName="window-drag-handle"
                    className="relative flex-col overflow-hidden border border-neutral-300"
                    onMouseDown={() => focusWindow("gallery")}
                    style={{ zIndex: getZIndex("gallery"), }}
                >
                    <div className="window-drag-handle bg-neutral-200 p-2 cursor-grab active:cursor-grabbing text-neutral-700 text-xs font-bold">
                        Selected Images
                    </div>
                    <div className="flex bg-white p-4 w-full h-full gap-4 overflow-auto">
                        {imageDataset.map((item) => (
                            <div key={item.id} className="h-[90%] aspect-square bg-neutral-400 rounded">
                                <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                            </div>
                        ))}
                    </div>
                </Rnd>
            )}

            <div className="Editing"
                style={{zIndex: getZIndex("edits")}}
                onMouseDown={() => focusWindow("edits")}>
                <ImageEditing initialImages={imageDataset}/>
            </div>

            <div className="Main-Image-Viewer">
                Before | After
            </div>

            

            <div className="Properties"
                onMouseDown={() => focusWindow("properties")}
                style={{ zIndex: getZIndex("properties") }}>

                <button onClick={togglePropDrawer}
                    className="fixed top-0 bottom-0 -right-26 bg-blue-lavender text-light-white hover:bg-mooder-blue     hover:right-0 transition-colors"
                >
                    <div className="flex items-center pr-2">
                        <MdKeyboardDoubleArrowLeft className="w-8 h-8"/>
                        Create Model   
                    </div>
                </button>

                <div className={isPropOpen ? 
                    "fixed top-0 right-0 w-[25vw] h-full bg-blue-lavender transition-transform transform translate-x-0" : 
                    "fixed top-0 -right-8 w-[25vw] h-full bg-blue-lavender transition-transform transform translate-x-full"}
                >
                    <button onClick={togglePropDrawer}
                        className="fixed -left-8 h-full bg-mooder-blue text-light-white hover:bg-anastasia transition-colors"
                    >
                        <MdKeyboardDoubleArrowRight className="w-8 h-8"/>
                    </button>
                    <div className="p-2 text-light-white text-xs text-center font-bold">
                        Properties
                    </div>
                    <div className="flex-1 p-6 text-white overflow-y-auto flex flex-col gap-4">
                        <div>
                            <label className="block text-sm mb-1 font-mono">Name:</label>
                            <input type="text" className="w-full p-2 bg-[#e6e6e6] text-black outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm mb-1 font-mono">Description:</label>
                            <textarea className="w-full p-2 bg-[#e6e6e6] text-black h-24 outline-none resize-none"></textarea>
                        </div>
                        <div>
                            <label className="block text-sm mb-1 font-mono">File Type:</label>
                            <input type="text" className="w-full p-2 bg-[#e6e6e6] text-black outline-none" />
                        </div>
                        
                        <div className="mt-4 font-mono text-sm space-y-3 flex-1">
                            <p>Object Quality:</p>
                            <p>Poly Counts:</p>
                            <p>Number of Images:</p>
                            <p>Texture Resolution:</p>
                            <p>Visibility:</p>
                        </div>

                        <button className="w-full py-3 bg-blue-periwinkle text-black font-semibold tracking-widest hover:bg-light-gray transition-colors">
                            Create Model Now
                        </button>
                    </div>
                    
                </div>
            </div>
        </div>
    )
}