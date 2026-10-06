import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

// NOTEBOOK:
// Flow:
// Parent spawn child with tabs list
// Change Child State
// User Select tabs, return data from child to parent

export type tabs = {
    items: {id:string, name:string}[],
    selectedItem: (id:number) => void,
    bg_primary?: string,
    bg_selected?: string,
    bg_hover?: string,
    border_color?: string,
    text_color?: string,
    selected_text_color?: string,
}

export default function TabSelect({items, selectedItem, bg_primary, bg_selected, bg_hover, border_color, text_color, selected_text_color}:tabs) {
    const [activeTabIndex, setActiveTabIndex] = useState<number>(0);
    const toggleReturn = (index:number) => {
        setActiveTabIndex(index)
        selectedItem(index)
        return selectedItem
    }

    useEffect(() => {
        if (activeTabIndex === null) {
        return;
        }

    }, [activeTabIndex, items]);

    return (
        <div className="flex flex-row w-full h-full gap-0.5">
            {items.map((tab, index) => {
                const isActive = activeTabIndex === index;

                return (
                    <div key={index} className={`${border_color ? `border ${border_color}` : ""}  h-fit w-full text-center`}>
                        <AnimatePresence key={index} initial={false}>
                            {isActive ? (
                                <motion.button
                                    key={index}
                                    initial={{ opacity: 0, scale: 0 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0 }}
                                    className={`w-full ${bg_selected || "bg-blue-lavender"} rounded-md p-2 ${selected_text_color || "text-light-blue"} text-xs`}
                                    onClick={() => toggleReturn(index)}
                                    whileTap={{ y: 1 }}
                                >
                                    {tab.name}
                                </motion.button>
                            ) : 
                                <motion.button
                                    key={index}
                                    initial={{ opacity: 0, scale: 0 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0 }}
                                    className={`w-full ${bg_primary || "bg-trendy-blue"} hover:${bg_hover || "bg-blue-lavender-hover"} rounded-md p-2 ${text_color || "text-light-blue"} text-xs`}
                                    onClick={() => toggleReturn(index)}
                                    whileTap={{ y: 1 }}
                                >
                                    {tab.name}
                                </motion.button>
                            }
                        </AnimatePresence>
                    </div>
                    );
            })}
        </div>
    )
}