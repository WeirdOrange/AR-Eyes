import { FiChevronDown } from "react-icons/fi";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

interface DropdownProps {
  options: { icon: React.ComponentType, text: string }[];
  selectedItem?: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export default function StaggeredDropDown ({
  options, selectedItem, isOpen, onToggle, onClose}:DropdownProps) {
  // const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(selectedItem || options[0].text);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event:MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        if (isOpen) {
          console.log("Clicked outside dropdown");
          onClose();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  const handleToggle = (data:string) => {
    setSelected(data);
    onClose();
  }
  
  return (
      <motion.div animate={isOpen ? "open" : "closed"} ref={dropdownRef} className="relative">
        <button
          onClick={() => onToggle()}
          className="flex items-center gap-2 px-3 py-1 rounded-md text-indigo-50 bg-indigo-500 hover:bg-indigo-500 transition-colors"
        >
          <span className="font-dm text-xs">{selected}</span>
          <motion.span variants={iconVariants}>
            <FiChevronDown />
          </motion.span>
        </button>

        <motion.ul
          initial={wrapperVariants.closed}
          variants={wrapperVariants}
          style={{ originY: "top", translateX: "-50%" }}
          className="flex flex-col gap-2 p-2 w-32 rounded-lg z-51 bg-white shadow-xl absolute top-[120%] left-[20%] overflow-hidden"
        >
            {options.map((items, index) => {
                return (
                    <motion.li
                    key={index}
                    variants={itemVariants}
                    onClick={() => handleToggle(items.text)}
                    className="flex items-center gap-2 w-full p-2 text-xs font-medium whitespace-nowrap rounded-md hover:bg-indigo-100 text-slate-700 hover:text-indigo-500 transition-colors cursor-pointer"
                    >
                    <items.icon />
                    <span>{items.text}</span>
                    </motion.li>
                )
            })}
        </motion.ul>
      </motion.div>
  );
};

const wrapperVariants = {
  open: {
    scaleY: 1,
    transition: {
        duration: 0.2,
        when: "beforeChildren",
        staggerChildren: 0.1,
    },
  },
  closed: {
    scaleY: 0,
    transition: {
        duration: 0.2,
        when: "afterChildren",
    },
  },
};

const iconVariants = {
  open: { rotate: 180 },
  closed: { rotate: 0 },
};

const itemVariants = {
  open: {
    opacity: 1,
    y: 0,
    transition: {
        duration: 0.5,
      when: "beforeChildren",
    },
  },
  closed: {
    opacity: 0,
    y: -15,
    transition: {
        duration: 0.5,
      when: "afterChildren",
    },
  },
};

const actionIconVariants = {
  open: { scale: 1, y: 0 },
  closed: { scale: 0, y: -7 },
};