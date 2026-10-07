import { useState, type FC } from "react";
import type { ManualCameraProps } from "./CameraTypes";
import { IoMdOptions } from "react-icons/io";

interface ManualControlPanelProps {
    settings: ManualCameraProps;
    capabilities: any;
    onChange: (updated: Partial<ManualCameraProps>) => void;
}

export const ManualCameraControlPanel: FC<ManualControlPanelProps> = ({
    settings, capabilities, onChange
}) => {
    if (!capabilities) return null;
    const [openManual, setOpenManual] = useState<boolean>(false)

    return (
        <div className={`absolute right-4 top-16 z-30 bg-black/75 backdrop-blur-md rounded-xl text-white ${openManual ? "w-64" : "w-12"} space-y-4 max-h-[75vh] overflow-y-auto text-xs`}
        
        >
            <div className="w-full p-4" onClick={() => setOpenManual(!openManual)}>
                <IoMdOptions/>
            </div>

            {openManual && (
                <div className="p-4 pt-0">
                        <h4 className="font-bold border-b border-gray-700 pb-2 text-sm text-light-purple">
                            Hardware Adjustments
                        </h4>

                    {/* Focus Distance */}
                    {capabilities.focusDistance && (
                        <div>
                            <div className="flex justify-between mb-1">
                                <span>Focus Distance</span>
                                <span>{settings.focusDistance?.toFixed(2) ?? capabilities.focusDistance.min}m</span>
                            </div>
                            <input
                                type="range"
                                min={capabilities.focusDistance.min}
                                max={capabilities.focusDistance.max}
                                step={capabilities.focusDistance.step || 0.05}
                                value={settings.focusDistance ?? capabilities.focusDistance.min}
                                onChange={(e) => onChange({ focusMode: "manual", focusDistance: parseFloat(e.target.value) })}
                                className="w-full accent-light-purple"
                            />
                        </div>
                    )}

                    {/* White Balance / Color Temperature */}
                    {capabilities.colorTemperature && (
                        <div>
                            <div className="flex justify-between mb-1">
                                <span>Color Temp (WB)</span>
                                <span>{settings.colorTemperature ?? 5000}K</span>
                            </div>
                            <input
                                type="range"
                                min={capabilities.colorTemperature.min}
                                max={capabilities.colorTemperature.max}
                                step={capabilities.colorTemperature.step || 100}
                                value={settings.colorTemperature ?? 5000}
                                onChange={(e) => onChange({ whiteBalanceMode: "manual", colorTemperature: parseInt(e.target.value) })}
                                className="w-full accent-light-purple"
                            />
                        </div>
                    )}

                    {/* Exposure Compensation */}
                    {capabilities.exposureCompensation && (
                        <div>
                            <div className="flex justify-between mb-1">
                                <span>Exposure EV</span>
                                <span>{settings.exposureCompensation ?? 0}</span>
                            </div>
                            <input
                                type="range"
                                min={capabilities.exposureCompensation.min}
                                max={capabilities.exposureCompensation.max}
                                step={capabilities.exposureCompensation.step || 0.5}
                                value={settings.exposureCompensation ?? 0}
                                onChange={(e) => onChange({ exposureCompensation: parseFloat(e.target.value) })}
                                className="w-full accent-light-purple"
                            />
                        </div>
                    )}

                    {/* ISO Sensitivity */}
                    {capabilities.iso && (
                        <div>
                            <div className="flex justify-between mb-1">
                                <span>ISO</span>
                                <span>{settings.iso ?? capabilities.iso.min}</span>
                            </div>
                            <input
                                type="range"
                                min={capabilities.iso.min}
                                max={capabilities.iso.max}
                                step={capabilities.iso.step || 50}
                                value={settings.iso ?? capabilities.iso.min}
                                onChange={(e) => onChange({ exposureMode: "manual", iso: parseInt(e.target.value) })}
                                className="w-full accent-light-purple"
                            />
                        </div>
                    )}

                    {/* Torch / Light Switch */}
                    {capabilities.torch && (
                        <div className="flex items-center justify-between pt-2 border-t border-gray-700">
                            <span>Scan Light (Torch)</span>
                            <button
                                onClick={() => onChange({ torch: !settings.torch })}
                                className={`px-3 py-1 rounded font-bold ${
                                    settings.torch ? "bg-amber-400 text-black" : "bg-gray-700 text-white"
                                }`}
                            >
                                {settings.torch ? "ON" : "OFF"}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}