import React, { useState, useRef, useEffect, createContext, useContext } from 'react';

interface SelectContextType {
  value: string;
  onValueChange: (value: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  selectedLabel: string;
}

const SelectContext = createContext<SelectContextType | null>(null);

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({ value, onValueChange, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);
  
  // Find selected label from SelectItems
  let selectedLabel = value;
  React.Children.forEach(children, (child: any) => {
    if (child?.type === SelectContent) {
      React.Children.forEach(child.props.children, (item: any) => {
        if (item?.type === SelectItem && item.props.value === value) {
          selectedLabel = item.props.children;
        }
      });
    }
  });
  
  const contextValue: SelectContextType = {
    value,
    onValueChange,
    isOpen,
    setIsOpen,
    selectedLabel,
  };
  
  return (
    <SelectContext.Provider value={contextValue}>
      <div ref={selectRef} className="relative">
        {children}
      </div>
    </SelectContext.Provider>
  );
};

export const SelectTrigger: React.FC<React.HTMLAttributes<HTMLButtonElement>> = ({
  className = '',
  children,
  ...props
}) => {
  const context = useContext(SelectContext);
  if (!context) return null;
  
  return (
    <button
      type="button"
      className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent relative ${className}`}
      onClick={() => context.setIsOpen(!context.isOpen)}
      {...props}
    >
      <span className="block truncate">{children || context.selectedLabel}</span>
      <span className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </span>
    </button>
  );
};

export const SelectValue: React.FC = () => {
  const context = useContext(SelectContext);
  return <>{context?.selectedLabel || ''}</>;
};

interface SelectContentProps {
  children: React.ReactNode;
}

export const SelectContent: React.FC<SelectContentProps> = ({ children }) => {
  const context = useContext(SelectContext);
  if (!context || !context.isOpen) return null;
  
  return (
    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
      {React.Children.map(children, (child: any) => {
        if (child?.type === SelectItem) {
          return React.cloneElement(child, {
            onClick: () => {
              context.onValueChange(child.props.value);
              context.setIsOpen(false);
            },
          });
        }
        return child;
      })}
    </div>
  );
};

interface SelectItemProps {
  value: string;
  children: React.ReactNode;
  onClick?: () => void;
}

export const SelectItem: React.FC<SelectItemProps> = ({ value, children, onClick }) => {
  const context = useContext(SelectContext);
  const isSelected = context?.value === value;
  
  return (
    <div
      className={`px-3 py-2 cursor-pointer hover:bg-gray-100 ${isSelected ? 'bg-blue-50' : ''}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

