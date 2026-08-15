import { motion } from "motion/react";
import { useState } from "react";
import { FiHome } from "react-icons/fi";

export const Sidebar = () => {
  const [open, setOpen] = useState<boolean>(false);
  const [selected, setSelected] = useState<string>("");

  return (
    <>
    <motion.nav
      layout
      className={`sticky ${open ? "top-0 left-0 w-52 h-16 p-2" : "top-4 left-4 w-48 h-12 p-2"} flex shrink-0 rounded items-center gap-2 bg-light-white z-20`}
    >
      <div className="flex w-12 h-full">
        <div className="w-full h-full bg-red-600"></div>
      </div>

      <div className="w-32 h-full" onClick={() => setOpen(!open)}>
        <div className="w-full h-full bg-anastasia"></div>
      </div>
    </motion.nav>
    
    <div className={`absolute top-0 left-0 h-screen w-52 z-19 pt-20 bg-light-blue ${open ? "" : "hidden"}`}>
      <Option
        Icon={FiHome}
        title="Dashboard"
        selected={selected}
        setSelected={setSelected}
        open={open}
        notifs={0}
      />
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
      className={`h-12 w-full bg-light-blue items-center rounded-md flex transition-colors ${selected === title ? "bg-indigo-100 text-indigo-800" : "text-slate-500 hover:bg-slate-100"}`}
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
