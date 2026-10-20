// import { useEffect } from "react";
import Slider from "../Slider";

interface EditorSliderProps {
    title: string;
    value: number;
    setValue: (value:number) => void;
}

export default function EditorSlider ({title, value = 0, setValue}: EditorSliderProps) {
    // useEffect(() => {
    //     console.log(title, " value: ", value);
    // }, [value])

    return (
        <div className="text-left">
            <div className="flex justify-between">
                <label className="w-[40%] text-sm font-light font-barlow text-left text-light-white">{title}: </label>
                <p className="text-sm font-light font-barlow text-right">{value}</p>
            </div>
            <Slider value={value} setValue={setValue}/>
        </div>
    )
}