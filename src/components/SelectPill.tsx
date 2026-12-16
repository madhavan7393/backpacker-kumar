import React from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectPillProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

export const SelectPill: React.FC<SelectPillProps> = ({
  wrapperClassName = '',
  className = '',
  children,
  ...props
}) => {
  return (
    <div className={`relative inline-flex items-center ${wrapperClassName}`}>
      <select
        {...props}
        className={`appearance-none pl-3.5 pr-9 py-1.5 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-light-primary ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-light-on-surface dark:text-dark-on-surface"
      />
    </div>
  );
};
