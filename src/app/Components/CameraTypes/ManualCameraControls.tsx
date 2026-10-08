import { useState } from "react";
import type { ManualCameraProps } from "./CameraTypes";
import { IoMdOptions } from "react-icons/io";
import { InformationCircleIcon } from "@heroicons/react/20/solid";
import { ExclamationTriangleIcon } from "@heroicons/react/24/solid";

interface ManualControlPanelProps {
    settings: ManualCameraProps;
    capabilities: any;
    onChange: (updated: Partial<ManualCameraProps>) => void;
}

export const ManualCameraControlPanel = ({
    settings, capabilities, onChange
}: ManualControlPanelProps) => {
    if (!capabilities) return null;

    const supportFocus = Boolean(capabilities?.focusMode?.includes("manual") && capabilities?.focusDistance !== undefined);
    const supportExposure = Boolean(capabilities?.exposureMode?.includes("manual") || capabilities?.exposureCompensation !== undefined);
    const supportWB = Boolean(capabilities?.whiteBalanceMode?.includes("manual") || capabilities?.colorTemperature !== undefined);
    const supportTorch = Boolean(capabilities?.torch);

    const isFullyRestricted = !supportFocus && !supportExposure && !supportWB && !supportTorch;
    const isPartiallyRestricted = !supportFocus || !supportExposure;

    const [openManual, setOpenManual] = useState<boolean>(false);

    return (
        <div className={`absolute right-4 top-16 z-30 bg-black/75 backdrop-blur-md rounded-xl text-white ${openManual ? "w-64" : "w-12"} space-y-4 max-h-[75vh] overflow-y-auto text-xs`}>
            <div className="w-full p-4" onClick={() => setOpenManual(!openManual)}>
                <IoMdOptions/>
            </div>

            {openManual && (
                <div className="p-4 pt-0">
                    <h4 className="font-bold border-b border-gray-700 pb-2 text-sm text-light-purple">
                        Hardware Adjustments
                    </h4>

                {isFullyRestricted && (
                    <div className="bg-amber-500/15 border border-amber-500/30 rounded-lg p-3 text-amber-200 flex items-start gap-2.5">
                        <ExclamationTriangleIcon className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <p className="font-semibold text-xs text-amber-300">Manual Controls Restricted</p>
                            <p className="text-[11px] text-amber-200/80 leading-relaxed">
                                Your device/browser blocks web access to manual lens hardware. The camera will remain in continuous auto-focus.
                            </p>
                        </div>
                    </div>
                )}

                {!isFullyRestricted && !supportFocus && (
                    <div className="bg-blue-500/15 border border-blue-500/30 rounded-lg p-2.5 text-blue-200 flex items-start gap-2">
                        <InformationCircleIcon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-blue-200/90 leading-snug">
                            Manual focal distance is unsupported by this sensor. Focus is handled automatically.
                        </p>
                    </div>
                )}

                {/* Focus Distance */}
                {supportFocus && capabilities.focusDistance && (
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
                            value={settings.exposureCompensation?.toFixed(2) ?? 0}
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