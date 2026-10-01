
import { type FC, type ReactNode } from 'react';

interface TooltipProps {
  text: string;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

const TooltipButton: FC<TooltipProps> = ({
  text,
  children,
  position = 'top',
}) => {
  // Map positional variants to absolute positioning Tailwind classes
  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  // Map positional variants to arrow shape orientations
  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-gray-900 border-x-transparent border-b-transparent',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-gray-900 border-x-transparent border-t-transparent',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-gray-900 border-y-transparent border-r-transparent',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-gray-900 border-y-transparent border-l-transparent',
  };

  return (
    <div className="group relative inline-block">
      {/* Trigger element (Button) */}
      {children}

      {/* Tooltip Content wrapper */}
      <div
        className={`absolute pointer-events-none invisible opacity-0 transition-opacity duration-200 group-hover:visible group-hover:opacity-100 z-50 px-2.5 py-1.5 text-xs font-medium text-white bg-green-400 rounded shadow-md whitespace-nowrap ${positionClasses[position]}`}
        role="tooltip"
      >
        {text}
        {/* Tooltip Arrow */}
        <div className={`absolute border-4 ${arrowClasses[position]}`} />
      </div>
    </div>
  );
};

export default TooltipButton;