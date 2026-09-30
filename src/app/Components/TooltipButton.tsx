import { LuDownload } from "react-icons/lu";

export default function ToolTipButton () {
    return (
        <>
        <div id="hs-tooltip" className="grid grid-cols-3 gap-y-4 gap-x-2 max-w-60 mx-auto">
            <div className="col-start-2 text-center">
                <div className="hs-tooltip [--placement:auto] inline-block">
                <button type="button" className="hs-tooltip-toggle size-10 inline-flex justify-center items-center gap-2 rounded-full bg-muted border border-line-2 text-muted-foreground-2 hover:bg-primary-50 hover:border-primary-200 hover:text-primary focus:outline-hidden focus:bg-primary-50 focus:border-primary-200 focus:text-primary dark:hover:bg-primary-500/20 dark:hover:border-primary-900 dark:focus:bg-primary-500/20 dark:focus:border-primary-900">
                    <LuDownload />
                    <span className="hs-tooltip-content hs-tooltip-shown:opacity-100 hs-tooltip-shown:visible opacity-0 transition-opacity inline-block absolute invisible z-10 py-1 px-2 bg-tooltip border border-tooltip-line text-xs font-medium text-tooltip-foreground rounded-md shadow-2xs" role="tooltip">
                    Tooltip on top
                    </span>
                </button>
                </div>
            </div>
        </div>
        </>
    )
}