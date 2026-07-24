import { useState } from "react";
import { Rnd } from "react-rnd";

export default function DynamicTabs () {
    const [active, setActive] = useState<string>("viewer");
    
    const focusWindow = (windowName:string) => {
        setActive(windowName);
    };

    const getZIndex = (windowName:string) => (active === windowName ? 50 : 10);

    return (
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <Rnd
                default={{x: 20, y: 20, width: 600, height: 400}}
                minWidth={300}
                minHeight={200}
                bounds="parent"
                onMouseDown={() => focusWindow("viewer")}
                style={{zIndex: getZIndex("viewer")}}
                className="flex flex-col rounded shadow-2xl border border-neutral-700 overflow-hidden"
            >
                {/* Custom Drag Handle */}
                <div className="bg-neutral-800 p-2 cursor-grab active:cursor-grabbing text-neutral-400 text-xs flex items-center">
                    <span className="mr-2">{'<'} Back</span>
                    <span className="flex-1 text-center font-bold">Main Viewer</span>
                </div>
                {/* Panel Content */}
                <div className="flex-1 bg-[#323236] p-8 flex items-center justify-center">
                    <div className="bg-[#e6e6e6] w-full h-full rounded max-w-md max-h-64 shadow-inner"></div>
                </div>
            </Rnd>

            {/* 2. PROPERTIES PANEL */}
            {/* <Rnd
                default={{ x: 650, y: 20, width: 350, height: 600 }}
                minWidth={250}
                bounds="parent"
                onMouseDown={() => focusWindow("properties")}
                style={{ zIndex: getZIndex("properties") }}
                className="flex flex-col rounded shadow-2xl overflow-hidden border border-neutral-700"
            >
                <div className="bg-[#4a4f87] p-2 cursor-grab active:cursor-grabbing text-white/70 text-xs text-center font-bold">
                    Properties
                </div>
                <div className="flex-1 bg-[#5b619e] p-6 text-white overflow-y-auto flex flex-col gap-4">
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

                    <button className="w-full py-3 bg-[#b3b9ff] text-black font-semibold tracking-widest hover:bg-[#c9cdff] transition-colors">
                        Create Model Now
                    </button>
                </div>
            </Rnd> */}

            {/* 3. SELECTED IMAGES GALLERY */}
            {/* <Rnd
                default={{ x: 20, y: 450, width: 800, height: 250 }}
                minWidth={400}
                minHeight={150}
                bounds="parent"
                onMouseDown={() => focusWindow("gallery")}
                style={{ zIndex: getZIndex("gallery") }}
                className="flex flex-col rounded shadow-2xl overflow-hidden border border-neutral-300"
            >
                <div className="bg-neutral-200 p-2 cursor-grab active:cursor-grabbing text-neutral-700 text-xs font-bold">
                    Selected Images
                </div>
                <div className="flex-1 bg-white p-4 flex gap-4 overflow-x-auto items-center">
                     */}
                    {/* Placeholder for the robot images */}
                    {/* {[1, 2, 3, 4, 5].map((item) => (
                        <div key={item} className="h-full min-w-[120px] bg-neutral-400 rounded shrink-0"></div>
                    ))}
                </div>
            </Rnd> */}
        </div>
    )
}