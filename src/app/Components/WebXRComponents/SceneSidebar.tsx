import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { FiChevronsRight, FiHome } from "react-icons/fi";
import logo from "../../assets/AREYESLOGO2.svg"

import "@babylonjs/loaders/glTF";
import { loadModelToScene, resolveModelUrl } from "./LoadModeltoScene";
import { ModelPicker, type LibraryModel } from "./ModelPicker";
import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { useSceneMetaStore } from "./SceneStore";
import { LayersPanel } from "./LayersPanel";
import { ModelUpload } from "./ModelUpload";
import { ViewpointsPanel } from "./ViewPointsPanel";


export const Sidebar = ({ manager, userId, ready = false }: SceneComponentProp & {userId?: string | null; ready?: boolean }) => {
  const sceneTitle = useSceneMetaStore((state) => state.title);
  const [open, setOpen] = useState<boolean>(false);
  const [selected, setSelected] = useState<string>("");
  
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<"layers" | "models" | "views">("layers");
  const [libraryKey, setLibraryKey] = useState(0);

  // const [isChoosing, setIsChoosing] = useState<boolean>(false);
  // const [models, setModels] = useState([]);
  // const r2_Bucket_Url = import.meta.env.VITE_R2_PUBLIC_URL;

  const handleLoadModel = async (model: LibraryModel) => {
    try {
      setIsLoading(true);
      setLoadProgress(0);
      setLoadError(null);
      
      console.log("Manager reference:", manager);
    
      await loadModelToScene( {manager} , resolveModelUrl(model.r2_model_path), (progress) => {
          setLoadProgress(progress);

      }, {createdBy: userId, modelId: model.id, displayName: model.name});
      console.log("Model loaded successfully.");

      setIsLoading(false);
    } catch (error) {
      console.error("Error loading model:", error);
      setIsLoading(false);
    }
  }

  const toggleOpen = () => setOpen((value) => !value);

  // const fetchModels = async () => {
  //   try {
  //       const response = await fetch("/api/fetchModel");
  //       const data = await response.json();

  //       if (data.success) {
  //           const modelFiles = data.files.filter((f) => f.key.endsWith('.gltf') || f.key.endsWith('.glb') || f.key.endsWith('.obj'));
  //           setModels(modelFiles);
  //       }
  //   } catch (error) {
  //       console.error("Error fetching models:", error);
  //   }
  // }

  // const handleChooseModel = () => {
  //   setIsChoosing(true);
  //   fetchModels();
  // }

  // const toggleOpen = () => {
  //   if (open) {
  //     setOpen(false);
  //   } else {
  //     setIsChoosing(true);
  //     handleChooseModel();
  //     setOpen(true);
  //   }
  // }

  // useEffect(() => {
  //   fetchModels();
  // }, []);

  return (
    <>
    {isLoading && (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm z-50">
          <div className="w-64 bg-gray-200 rounded-full h-4 overflow-hidden">
              <div 
                  className="bg-blue-500 h-4 transition-all duration-200 ease-out"
                  style={{ width: `${loadProgress}%` }}
              />
          </div>
          <p className="text-white mt-2 font-bold">{loadProgress}% Loaded</p>
      </div>
    )}

    <motion.nav
      layout
      className={`sticky ${open ? "top-0 left-0 w-56 h-16 pr-2 pt-2 pb-2 bg-transparent" : "top-4 left-4 w-fit h-10 pl-2 pt-1 pb-1 bg-light-blue"} flex shrink-0 rounded items-center gap-2 z-20`}
    >
      <div className={`flex ${open ? "w-12" : "w-8"} aspect-square rounded overflow-hidden`}>
        <div className={`w-full rounded-md ${open ? "h-[80%] ml-2 -pr-1 hover:bg-light-blue" : "h-full hover:bg-light-white"}`}>
          <img src={logo} alt="" className="w-full h-full object-fit" onClick={() => window.location.href = "/Scene-Library"}/>
        </div>
      </div>

      <div 
      className={`w-fit h-full rounded overflow-hidden ${open ? "" : ""}`} 
      >
        <div className={`w-full h-fit flex ${open ? "items-center hover:bg-light-blue":"items-center hover:bg-slate-100"}`}
        onClick={() => toggleOpen()}>
          <p className={`w-full text-xs font-dm text-dark-gray pl-2 ${open ? "truncate" : ""}`}>{sceneTitle}</p>

          <div className="w-fit h-full pl-2">
            <ToggleClose open={open} setOpen={setOpen} />
          </div>
        </div>
      </div>
    </motion.nav>
    
    <div className={`absolute top-0 left-0 z-19 flex h-screen w-56 flex-col bg-light-white pt-16 ${open ? "" : "hidden"}`}>
      <div role="tablist" className="flex border-y border-gray-400">
        {(["layers", "models", "views"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium capitalize ${tab === t ? "bg-indigo-100 text-indigo-800" : "text-slate-500 hover:bg-light-blue"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {open &&
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {loadError && <p role="alert" className="px-2 pt-2 text-xs text-red-700">{loadError}</p>}
        {tab === "layers" && <LayersPanel manager={manager} ready={ready} />}
          {tab === "views" && <ViewpointsPanel manager={manager} />}
          {tab === "models" && (
            <>
              <ModelUpload onUploaded={() => setLibraryKey((k) => k + 1)} />
              <ModelPicker key={libraryKey} onPick={handleLoadModel} disabled={isLoading} />
            </>
        )}
      </div>
      }
    </div>

    {/* <div className="w-44 mt-16 border-t border-gray-400 overflow-y-auto overflow-x-hidden">
      <Option
        Icon={FiHome}
        title="Views"
        selected={selected}
        setSelected={setSelected}
        open={open}
        notifs={0}
      />
      <Option
        Icon={FiHome}
        title="Layers"
        selected={selected}
        setSelected={setSelected}
        open={open}
        notifs={0}
      />
        
      {open && (
        <>
          {loadError && <p role="alert" className="px-2 pt-2 text-xs text-red-700">{loadError}</p>}
          {selected === "Layers"
            ? <LayersPanel manager={manager} ready={ready} />
            : <ModelPicker onPick={handleLoadModel} disabled={isLoading} />}
        </>
      )}
    </div> */}
    </>
  );
};

interface OptionProps {
  Icon: React.ComponentType;
  title: string;
  selected: string;
  setSelected: (title:string) => void;
  open: boolean;
  notifs: number;
}

const Option = ({ Icon, title, selected, setSelected, open, notifs }: OptionProps) => {
  return (
    <motion.button
      layout
      onClick={() => setSelected(title)}
      className={`h-12 w-full bg-light-white items-center flex transition-colors ${selected === title ? "bg-indigo-100 text-indigo-800" : "text-slate-500 hover:bg-light-blue"}`}
    >
      <motion.div
        layout
        className="grid h-fit w-10 place-content-center text-lg"
      >
        <Icon />
      </motion.div>
      {open && (
        <motion.span
          layout
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.125 }}
          className="text-xs font-medium"
        >
          {title}
        </motion.span>
      )}

      {notifs > 0 && open && (
        <motion.span
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            opacity: 1,
            scale: 1,
          }}
          style={{ y: "-50%" }}
          transition={{ delay: 0.5 }}
          className="absolute right-2 top-1/2 size-4 rounded bg-indigo-500 text-xs text-white"
        >
          {notifs}
        </motion.span>
      )}
    </motion.button>
  );
};

interface toggleProp {
  open: boolean;
  setOpen: (open:boolean) => void;
}

const ToggleClose = ({ open, setOpen }: toggleProp) => {
  return (
    <motion.button
      layout
      onClick={() => setOpen(!open)}
      className={`transition-colors ${open ? "hover:bg-light-blue" : "hover:bg-slate-100 "}`}
    >
      <div className="flex items-center">
        <motion.div
          layout
          className={`grid text-lg text-dark-blue size-8 ${open ? "place-content-center" : "place-content-center"}`}
        >
          <FiChevronsRight
            className={`transition-transform ${open && "rotate-180"}`}
          />
        </motion.div>
      </div>
    </motion.button>
  );
};