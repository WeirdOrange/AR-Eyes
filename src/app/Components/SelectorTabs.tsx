import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

// NOTEBOOK:
// Flow:
// Parent spawn child with tabs list
// Change Child State
// User Select tabs, return data from child to parent

export type tabs = {
    items: {id:string, name:string}[],
    selectedItem: (id:number) => void,
}

export default function TabSelect({items, selectedItem}:tabs) {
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

        console.log(items[activeTabIndex]);

    }, [activeTabIndex, items]);

    return (
        <div className="flex flex-row w-full h-full">
            {items.map((tab, index) => {
                const isActive = activeTabIndex === index;

                return (
                    <div className="border-light-gray border h-fit w-full text-center">
                        <AnimatePresence key={index} initial={false}>
                            {isActive ? (
                                <motion.button
                                    key={index}
                                    initial={{ opacity: 0, scale: 0 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0 }}
                                    className="w-full bg-trendy-blue rounded-md p-2 text-light-blue text-xs"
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
                                    className="w-full bg-blue-lavender rounded-md p-2 text-black text-xs"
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