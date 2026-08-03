"use client"

import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

export default function ExitAnimation(visibility) {
    const [isVisible, setIsVisible] = useState(visibility||true);

    return (
        <div className="flex flex-col w-full h-full">
            <AnimatePresence initial={false}>
                {isVisible ? (
                    <motion.button
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0 }}
                        className="bg-trendy-blue rounded-md p-2 text-light-blue text-xs"
                        onClick={() => setIsVisible(!isVisible)}
                        whileTap={{ y: 1 }}
                    >
                        {isVisible ? "Choosen" : "Select Me"}
                    </motion.button>
                ) : 
                    <motion.button
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0 }}
                        className="bg-blue-lavender rounded-md p-2 text-black text-xs"
                        onClick={() => setIsVisible(!isVisible)}
                        whileTap={{ y: 1 }}
                    >
                        {isVisible ? "Choosen" : "Select Me"}
                    </motion.button>
                }
            </AnimatePresence>
        </div>
    )
}
