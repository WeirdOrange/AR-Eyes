'use client'
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";
import ShortNavBar from "../Components/ShortNavBar.tsx"
import {
  FiEdit,
  FiTrash,
  FiShare,
  FiPlusSquare,
} from "react-icons/fi";

import { useEffect, useState } from "react";
import { Rnd } from "react-rnd";
import ImageEditing from "../Components/ModelComponents/ImageEditing.tsx";
import ImportedGallery from "../Components/ModelComponents/ImportedGallery.tsx";
import TabSelect from "../Components/SelectorTabs.tsx";
import StaggeredDropDown from "../Components/Dropdown.tsx";
import ImageSlider from "../Components/ImageSlider.tsx";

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

const tabs = [
  {
    id: "OBJ",
    name: "OBJ",
  },
  {
    id: "PLY",
    name: "PLY",
  },
  {
    id: "GLB",
    name: "GLB",
  },
  {
    id: "GLTF",
    name: "GLTF",
  },
];

const options = [
    {icon: FiEdit, text: "Edit"},
    {icon: FiPlusSquare, text: "Duplicate"},
    {icon: FiShare, text: "Share"},
    {icon: FiTrash, text: "Remove"},
]


export default function InputGallery() {
    const [isPropOpen, setIsPropOpen] = useState(true);
    const togglePropDrawer = () => {
        setIsPropOpen(!isPropOpen);
    };
    
    const [active, setActive] = useState<string>("gallery");
    const focusWindow = (windowName:string) => {
        setActive(windowName);
    };

    const getZIndex = (windowName:string) => (active === windowName ? 50 : 0);
    const [startY, setStartY] = useState<number>(0);
    const [startX, setStartX] = useState<number>(0);

    // Temp Data Handling
    const [childData, setChildData] = useState('');
    const handleFromChild = (data) => {
        setChildData(data);
        console.log(childData);
    }
    const [fileData, setFileData] = useState<number>(0);
    const handleFromFile = (data) => {
        setFileData(parseInt(data));
        console.log("File: ", tabs[fileData]);
    }
    
    const [activeDropdown, setActiveDropdown] = useState<string>("");
    const toggleDropdown = (data:string) => {
        setActiveDropdown((prev) => (prev === data ? "" : data));
    }
    const closeDropdown = () => {
        setActiveDropdown("");
    }

    useEffect(() => {
        const setInitialPosition = () => {
            const screenHeight = window.innerHeight;
            setStartY(screenHeight * 0.7505);
            setStartX(window.innerWidth * 0.7505);
        };
        setInitialPosition();
        
    }, []);
    
    return (
        <div className="relative bg-light-white w-full h-screen items-center justify-center overflow-hidden">
            <ShortNavBar />
            
            <div className="Main-Image-Viewer">
                <ImageSlider imageUrl="https://images.unsplash.com/photo-1765206685652-da5e0873327e?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" />
            </div>

            <div className="Editing"
                style={{zIndex: getZIndex("edits")}}
                onMouseDown={() => focusWindow("edits")}>
                <ImageEditing initialImages={imageDataset}/>
            </div>

            

            <div className="Properties"
                onMouseDown={() => focusWindow("properties")}
                style={{ zIndex: getZIndex("properties") }}>

                <button onClick={togglePropDrawer}
                    className="fixed top-0 bottom-0 -right-26 h-[75%] bg-blue-lavender text-light-white hover:bg-mooder-blue hover:right-0 transition-colors"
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

                    <div className="w-full h-full flex flex-col space-y-4">
                        <div className="p-2 text-light-white text-xs text-center font-bold">
                            Properties
                        </div>
                        
                        <div className="w-full h-full pl-6 pr-6 text-white overflow-y-auto overflow-x-hidden flex flex-col text-left gap-4">
                            <div>
                                <label className="block text-xs mb-1 font-mono">Name:</label>
                                {/* TODO: ADD MAX CHARACTER AMOUNT */}
                                <input type="text" className="w-full p-2 bg-[#e6e6e6] text-black text-xs outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs mb-1 font-mono">Description:</label>
                                <textarea className="w-full h-15 pt-1 pb-1 pl-2 pr-2 bg-[#e6e6e6] text-black text-xs outline-none resize-none"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs mb-1 font-mono">File Type:</label>
                                <TabSelect items={tabs} selectedItem={handleFromFile}/>
                            </div>
                            
                            <div className="w-full flex justify-between items-center">
                                <label className="block text-xs mb-1 font-mono">Object Quality:</label>
                                <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "quality"} onToggle={() => toggleDropdown("quality")} onClose={closeDropdown} />
                            </div>
                            
                            <div className="w-full flex justify-between items-center">
                                <label className="block text-xs mb-1 font-mono">Poly Counts:</label>
                                <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "polyCounts"} onToggle={() => toggleDropdown("polyCounts")} onClose={closeDropdown} />
                            </div>
                            
                            <div className="w-full flex justify-between items-center">
                                <label className="block text-xs mb-1 font-mono">Number of Images:</label>
                                <p className="text-sm font-mono">90/200</p>
                            </div>
                            
                            <div className="w-full flex justify-between items-center">
                                <label className="block text-xs mb-1 font-mono">Texture Resolution:</label>
                                <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "resolution"} onToggle={() => toggleDropdown("resolution")} onClose={closeDropdown} />
                            </div>

                            <div className="w-full flex justify-between items-center">
                                <label className="block text-xs mb-1 font-mono">Visibility:</label>
                                <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "visibility"} onToggle={() => toggleDropdown("visibility")} onClose={closeDropdown} />
                            </div>

                        </div>

                        <div className="mt-auto h-[20%]">
                            <button className="w-[90%] py-3 h-[60%] bg-blue-periwinkle text-black font-semibold text-sm tracking-widest hover:bg-light-gray transition-colors">
                                Create Model Now
                            </button>
                        </div>
                    </div>
                    
                        {startY !== 0 && (
                            <Rnd
                                default={{ x: 0, y: startY, width: "25vw", height: "25vh" }}
                                bounds="parent"
                                dragHandleClassName="window-drag-handle"
                                className="relative flex-col overflow-hidden border border-neutral-300"
                                onMouseDown={() => focusWindow("gallery")}
                                style={{ zIndex: getZIndex("gallery"), }}
                            >
                                <ImportedGallery initialImages={imageDataset} onDataSubmit={handleFromChild}/>
                            </Rnd>
                        )}
                </div>
            </div>
        </div>
    )
}