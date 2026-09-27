import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";
import ShortNavBar from "../Components/ShortNavBar.tsx"
import {
  FiEdit,
  FiTrash,
  FiShare,
  FiPlusSquare,
} from "react-icons/fi";

import { useEffect, useRef, useState } from "react";
import ImageEditing from "../Components/ModelComponents/ImageEditing.tsx";
import ImportedGallery from "../Components/ModelComponents/ImportedGallery.tsx";
import TabSelect from "../Components/SelectorTabs.tsx";
import StaggeredDropDown from "../Components/Dropdown.tsx";
import ImageSlider from "../Components/ImageSlider.tsx";
import { Rnd } from "react-rnd";
import { ArrowLeftIcon } from "@heroicons/react/20/solid";

//TEMPORARY DATA
// const context = import.meta.glob('../assets/*.{png,jpg,jpeg,svg}',{eager:true})
// const imageDataset = Object.entries(context).map(([path,module], index) => {
//     const idNo = index + 1;
//     return{
//         id: idNo.toString(),
//         name: path.split('/').pop(),
//         url: module.default,
//         edits: { normalize: false, clahe: false, sharpenAmount: 0 }
        
//     }
// })

const tabs = [
    {
        id: "Properties",
        name: "Properties",
    },
    {
        id: "Images",
        name: "Images",
    }
]

const fileTypes = [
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
    const [isGallerySelected, setIsGallerySelected] = useState(false);
    const handleTabChange = (tabId:number) => {
        if (tabId === 0) {
            setIsGallerySelected(false);
        } else if (tabId === 1) {
            setIsGallerySelected(true);
        }
    }
    
    const [isEditOpen, setIsEditOpen] = useState(true);
    const toggleEditDrawer = () => {
        setIsEditOpen(!isEditOpen);
    };
    
    // const [active, setActive] = useState<string>("gallery");
    // const focusWindow = (windowName:string) => {
    //     setActive(windowName);
    // };

    const imageSliderRef = useRef<Rnd | null>(null);
    const [rndHeight, setRndHeight] = useState<number>(0);
    const [elementHeight, setEleHeight] = useState<number>(window.innerHeight*0.6);

    // const getZIndex = (windowName:string) => (active === windowName ? 50 : 0);
    const [startY, setStartY] = useState<number>(0);
    
    // Temp Data Handling
    const [childData, setChildData] = useState('No Image Found');
    // const handleFromChild = (data) => {
    //     const index = parseInt(data) - 1;
    //     setChildData(imageDataset[index]?.url);
    //     console.log(childData);
    // }
    
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const handleImagefromGallery = (data) => {
        setChildData(data);
        console.log(childData);
    }
    const handleSaveUploadedImages = (files:File[]) => {
        setImageFiles(files)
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

    const handleStartReconstruction = () =>{
        
    }

    useEffect(() => {
        const setInitialPosition = () => {
            const screenHeight = window.innerHeight;
            setStartY(screenHeight * 0.6);

            if (!imageSliderRef.current) return;
            setEleHeight(screenHeight * 1.01 - rndHeight)
        };
        setInitialPosition();
        console.log(imageFiles)
        
    }, [rndHeight]);
    
    return (
        <div className="relative bg-steel-gray w-full h-screen items-center justify-center overflow-hidden">
            <ShortNavBar />
            
            <div className={`absolute top-[2.5%] z-50 ${isEditOpen ? 'left-[2%]' : 'left-[5%]'}`}>
                <button type="button" className="font-dm text-xs flex text-normal-gray">
                    <ArrowLeftIcon className="w-4 mr-2" />
                    Return
                </button>
            </div>

            <div className="Main-Image-Viewer pt-8">
                <ImageSlider imageUrl={childData}/>
            </div>

            <div className="Editing"
                // style={{zIndex: getZIndex("edits")}}
                // onMouseDown={() => focusWindow("edits")}
                >
                <ImageEditing elementHeight={elementHeight} isEditOpen={isEditOpen} toggleEditDrawer={toggleEditDrawer}/>
            </div>

            {startY !== 0 && (
                <Rnd
                    ref={imageSliderRef}
                    default={{ x: 0, y: startY, width: "100%", height: "40vh" }}
                    bounds="parent"
                    dragHandleClassName="window-drag-handle"
                    className="relative flex-col overflow-hidden border border-neutral-300"
                    // onMouseDown={() => focusWindow("gallery")}
                    onResizeStop={(e, direction, ref, delta, position) => {
                        setRndHeight(ref.offsetHeight);
                    }}
                    // style={{ zIndex: getZIndex("gallery"), }}
                >
                    <ImportedGallery onDataSubmit={handleSaveUploadedImages} onImageSelected={handleImagefromGallery}/>
                </Rnd>
            )}

            <div className="Properties"
                // onMouseDown={() => focusWindow("properties")}
                // style={{ zIndex: getZIndex("properties") }}
                >

                <button onClick={togglePropDrawer}
                    className="fixed top-0 bottom-0 -right-20 bg-blue-lavender text-light-white hover:bg-mooder-blue hover:right-0 transition-colors"
                    style={{height: elementHeight}}
                >
                    <div className="flex items-center pr-2">
                        <MdKeyboardDoubleArrowLeft className="w-8 h-8"/>
                        Properties  
                    </div>
                </button>

                <div className={isPropOpen ? 
                    "fixed top-0 right-0 w-[23vw] bg-trendy-blue transition-transform transform translate-x-0" : 
                    "fixed top-0 -right-8 w-[23vw] bg-trendy-blue transition-transform transform translate-x-full"}
                    style={{height: elementHeight}}
                >
                    <button onClick={togglePropDrawer}
                        className="fixed -left-8 bg-mooder-blue text-light-white hover:bg-anastasia transition-colors"
                        style={{height: elementHeight}}
                    >
                        <MdKeyboardDoubleArrowRight className="w-8 h-8"/>
                    </button>

                    <div className="w-full h-full flex flex-col space-y-4">
                        <div className="p-2 text-light-white text-xs text-center font-bold">
                            <TabSelect items={tabs} selectedItem={handleTabChange} bg_primary="bg-trendy-blue" bg_selected="bg-blue-lavender" bg_hover="bg-blue-lavender-hover" text_color="text-purple-gray" selected_text_color="text-light-white"/>
                        </div>
                        
                        {isGallerySelected ? (
                            <div className="w-full h-full">
                                <p>Add Camera Points In Babylonjs</p>
                            </div>
                            
                        ):(
                            <>
                            <div className="w-full h-full pl-6 pr-6 text-white overflow-y-auto overflow-x-hidden flex flex-col text-left gap-4 scrollbar-minimal">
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
                                    <TabSelect items={fileTypes} selectedItem={handleFromFile} text_color="text-light-white" selected_text_color="text-light-white"/>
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
                                <button className="w-[90%] py-3 h-[60%] bg-blue-periwinkle text-black font-semibold text-sm tracking-widest hover:bg-light-gray transition-colors"
                                onClick={() => handleStartReconstruction(imageFiles)}>
                                    Create Model Now
                                </button>
                            </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}