import { useState } from "react";

interface SliderProps {
    value: number;
    setValue: (value:number) => void;
}

export default function Slider ({value = 0, setValue}: SliderProps) {
    const min = -100;
    const max = 100;
    const percentage = ((value - min) / (max - min)) * 100;

    const thumbWidth = 16;
    const offset = (thumbWidth / 2) - (percentage * (thumbWidth / 100));

    const handleSliding = (e) => {
        setValue(Number(e.target.value));
        console.log("Changing Value")
    }

    return (
        <div className="w-full text-black">
            <label htmlFor="basic-range-slider-usage" className="sr-only">Example range</label>
            <input type="range" 
            id="basic-range-slider-usage" aria-orientation="horizontal"
            min={min}
            max={max}
            step="1"
            value={value}
            onChange={handleSliding}
            onClick={() => console.log("Slider Clicked")}
            style={{backgroundSize: `calc(${percentage}% + ${offset}px) 100%`}}
            className="w-full h-1 cursor-pointer appearance-none rounded-xl
                disabled:opacity-50 disabled:pointer-events-none focus:outline-hidden

                bg-dark-gray
                bg-linear-to-r from-blue-periwinkle to-blue-periwinkle
                bg-no-repeat
                
                [&::-webkit-slider-thumb]:w-3
                [&::-webkit-slider-thumb]:h-3
                [&::-webkit-slider-thumb]:-mt-0.5
                [&::-webkit-slider-thumb]:appearance-none
                [&::-webkit-slider-thumb]:bg-blue-periwinkle
                [&::-webkit-slider-thumb]:border-2
                [&::-webkit-slider-thumb]:border-light-white
                [&::-webkit-slider-thumb]:shadow-(color:dark-gray)
                [&::-webkit-slider-thumb]:rounded-full
                [&::-webkit-slider-thumb]:transition-all
                [&::-webkit-slider-thumb]:duration-150
                [&::-webkit-slider-thumb]:ease-in-out

                [&::-moz-range-thumb]:w-2
                [&::-moz-range-thumb]:h-2
                [&::-moz-range-thumb]:appearance-none
                [&::-moz-range-thumb]:bg-blue-periwinkle
                [&::-moz-range-thumb]:rounded-full
                [&::-moz-range-thumb]:transition-all
                [&::-moz-range-thumb]:duration-150
                [&::-moz-range-thumb]:ease-in-out

                [&::-webkit-slider-runnable-track]:w-full
                [&::-webkit-slider-runnable-track]:h-2
                [&::-webkit-slider-runnable-track]:bg-transparent
                [&::-webkit-slider-runnable-track]:rounded-full

                [&::-moz-range-track]:w-full
                [&::-moz-range-track]:h-2
                [&::-moz-range-track]:bg-transparent
                [&::-moz-range-track]:rounded-full"  />
        </div>
    )
}