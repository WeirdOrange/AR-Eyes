import { motion } from "motion/react";
import { useState } from "react";
import { FiChevronsRight, FiHome } from "react-icons/fi";
import logo from "../assets/AREYESLOGO2.svg"

export const Sidebar = () => {
  const [open, setOpen] = useState<boolean>(false);
  const [selected, setSelected] = useState<string>("");

  return (
    <>
    <motion.nav
      layout
      className={`sticky ${open ? "top-0 left-0 w-56 h-16 pr-2 pt-2 pb-2 bg-transparent" : "top-4 left-4 w-fit h-10 pl-2 pt-1 pb-1 bg-light-blue"} flex shrink-0 rounded items-center gap-2 z-20`}
    >
      <div className={`flex ${open ? "w-12" : "w-8"} aspect-square rounded overflow-hidden`}>
        <div className={`w-full rounded-md ${open ? "h-[80%] ml-2 -pr-1 hover:bg-light-blue" : "h-full hover:bg-light-white"}`}>
          <img src={logo} alt="" className="w-full h-full object-fit" onClick={() => window.location.href = "/Scene-Builder"}/>
        </div>
      </div>

      <div 
      className={`w-fit h-full rounded overflow-hidden ${open ? "" : ""}`} 
      >
        <div className={`w-full h-fit flex ${open ? "items-center hover:bg-light-blue":"items-center hover:bg-slate-100"}`}
        onClick={() => setOpen(!open)}>
          <p className={`w-full text-xs font-dm text-dark-gray pl-2 ${open ? "truncate" : ""}`}>Title of a Project</p>

          <div className="w-fit h-full pl-2">
            <ToggleClose open={open} setOpen={setOpen} />
          </div>
        </div>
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
          <Option
            Icon={FiHome}
            title=""
            selected={selected}
            setSelected={setSelected}
            open={open}
            notifs={0}
          />
      </div>


      <div className="w-44 mt-16 border-t border-gray-400">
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