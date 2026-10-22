import { FiChevronDown } from "react-icons/fi";
import { motion } from "framer-motion"; // Note: changed from "motion/react" to standard "framer-motion"
import { useEffect, useRef, useState } from "react";

const wrapperVariants = {
  open: {
    scaleY: 1,
    opacity: 1,
    transition: { duration: 0.2, when: "beforeChildren", staggerChildren: 0.05 },
  },
  closed: {
    scaleY: 0,
    opacity: 0,
    transition: { duration: 0.2, when: "afterChildren" },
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
    transition: { duration: 0.3 },
  },
  closed: {
    opacity: 0,
    y: -10,
    transition: { duration: 0.3 },
  },
};

export interface DropdownOption {
  icon?: React.ComponentType<{ className?: string }>;
  text: string;
  value?: string; 
}

interface DropdownProps {
  options: DropdownOption[];
  selectedItem?: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect?: (value: string) => void; 

  // Customization Props
  divStyle?: string;
  buttonStyle?: string;
  menuStyle?: string;
  itemStyle?: string;
}

export default function DropDownButton({
  options,
  selectedItem,
  isOpen,
  onToggle,
  onClose,
  onSelect,

  divStyle = "flex flex-col w-full h-fit",
  buttonStyle = "px-3 py-1 text-xs text-indigo-50 bg-indigo-500 hover:bg-indigo-600 rounded-md",
  menuStyle = "w-32 bg-white shadow-xl rounded-lg p-2 gap-2 mt-2",
  itemStyle = "text-xs rounded-md hover:bg-indigo-100 text-slate-700 hover:text-indigo-500 p-2"
}: DropdownProps) {
  
  // Sync internal state with external prop if it changes
  const [selected, setSelected] = useState(selectedItem || options[0].text || "");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedItem) setSelected(selectedItem);
  }, [selectedItem]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          onClose();
      }
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  const handleSelect = (text: string, value?: string) => {
    setSelected(text);
    if (onSelect) onSelect(value || text);
    onClose();
  };

  const handleItemKey = (e: KeyboardEvent<HTMLLIElement>, text: string, value?: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleSelect(text, value);
    }
  };

  return (
    <motion.div animate={isOpen ? "open" : "closed"} ref={dropdownRef} className={divStyle}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => onToggle()}
        className={`flex items-center justify-between gap-2 transition-colors font-dm ${buttonStyle}`}
      >
        <span className="w-full">{selected}</span>
        <motion.span variants={iconVariants}>
          <FiChevronDown />
        </motion.span>
      </button>

      <motion.ul
        initial={wrapperVariants.closed}
        variants={wrapperVariants}
        style={{ originY: "top" }}
        className={`w-full flex flex-col z-50 overflow-hidden ${menuStyle} ${isOpen ? "" : "hidden"}`}
      >
        {options.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.li
              key={index}
              role="option"
              aria-selected={item.text === selected}
              tabIndex={isOpen ? 0 : -1}
              variants={itemVariants}
              onClick={() => handleSelect(item.text, item.value)}
              onKeyDown={(e) => handleItemKey(e, item.text, item.value)}
              className={`flex items-center gap-2 font-medium whitespace-nowrap transition-colors cursor-pointer w-full ${itemStyle}`}
            >
              {Icon && <Icon className="shrink-0" />}
              <span>{item.text}</span>
            </motion.li>
          );
        })}
      </motion.ul>
    </motion.div>
  );
}
