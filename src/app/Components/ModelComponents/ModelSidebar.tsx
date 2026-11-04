import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { FiChevronsRight, FiHome } from "react-icons/fi";
import { RiArrowDropDownLine } from "react-icons/ri";
import logo from "../../assets/AREYESLOGO.svg"

import "@babylonjs/loaders/glTF";

export const ModelSidebar = () => {
  const [open, setOpen] = useState<boolean>(false);
  const [selected, setSelected] = useState<string>("");
  
  const toggleOpen = () => {
    if (open) {
      setOpen(false);
    } else {
      setOpen(true);
    }
  }


  return (
    <>
    <motion.nav
      layout
      className={`sticky ${open ? "top-0 left-0 w-56 h-16 pr-2 pt-2 pb-2 bg-transparent" : "top-4 left-4 w-28 h-10 p-2 bg-light-purple border-2 border-blue-periwinkle hover:bg-light-blue"} flex shrink-0 rounded items-center gap-2 z-20 content-center`}
    >
      <div className={`flex w-full h-full aspect-square rounded-md  justify-content-center items-center`}>
          <img src={logo} alt="" className="w-[80%] h-full object-fit" onClick={() => window.location.href = "/Model-Library"}/>
          {/* <RiArrowDropDownLine className="w-[20%] text-black" /> */}
      </div>
    </motion.nav>
    
    <div className={`absolute flex top-0 left-0 h-screen w-56 z-19 bg-light-white ${open ? "" : "hidden"}`}>
      <div className="w-12 pt-16 h-full border-r border-gray-400">
        <Option
          Icon={FiHome}
          title=""
          selected={selected}
          setSelected={setSelected}
          open={open}
          notifs={0}
        />
        <Option
          Icon={FiHome}
          title=""
          selected={selected}
          setSelected={setSelected}
          open={open}
          notifs={0}
        />
        <Option
          Icon={FiHome}
          title=""
          selected={selected}
          setSelected={setSelected}
          open={open}
          notifs={0}
        />
      </div>


      <div className="w-44 mt-16 border-t border-gray-400 overflow-y-auto overflow-x-hidden">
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
        
      </div>
    </div>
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