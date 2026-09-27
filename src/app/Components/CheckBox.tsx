import { useState } from "react";

export default function CheckBox ({isSelected}: {isSelected: boolean}) {
    const [isChecked, setIsChecked] = useState(false);

    const handleOnChange = () => {
        setIsChecked(!isChecked);
    };
    
    return (
        <div className="w-full space-y-3">
            <div className="flex items-center">
                <input type="checkbox" 
                className={`shrink-0 size-4 bg-transparent border-line-3 rounded-sm shadow-2xs text-primary`} 
                id="hs-default-checkbox" 
                checked={isSelected}
                onChange={handleOnChange}
                />
            </div>
        </div>
    )
}