import React, { useState, createContext, useContext } from "react";

interface TabsContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: number | string;
}

export interface TabsProps {
  items: TabItem[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  variant?: "default" | "pills" | "underline";
  className?: string;
  children: React.ReactNode;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  defaultTab,
  onChange,
  variant = "default",
  className = "",
  children,
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || items[0]?.id || "");

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const variantClasses = {
    default: "border-b border-neutral-700",
    pills: "",
    underline: "border-b border-neutral-700",
  };

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab: handleTabChange }}>
      <div className={className}>
        <div className={`flex gap-1 ${variantClasses[variant]}`}>
          {items.map((item) => (
            <TabButton key={item.id} item={item} variant={variant} />
          ))}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </TabsContext.Provider>
  );
};

interface TabButtonProps {
  item: TabItem;
  variant: "default" | "pills" | "underline";
}

const TabButton: React.FC<TabButtonProps> = ({ item, variant }) => {
  const { activeTab, setActiveTab } = useContext(TabsContext)!;
  const isActive = activeTab === item.id;

  const variantClasses = {
    default: `
      px-4 py-2 border-b-2 transition-colors
      ${isActive ? "border-blue-500 text-blue-400" : "border-transparent text-neutral-400 hover:text-neutral-200"}
    `,
    pills: `
      px-4 py-2 rounded-lg transition-colors
      ${isActive ? "bg-blue-600 text-white" : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800"}
    `,
    underline: `
      px-4 py-2 border-b-2 transition-colors
      ${isActive ? "border-blue-500 text-blue-400" : "border-transparent text-neutral-400 hover:text-neutral-200"}
    `,
  };

  return (
    <button
      onClick={() => !item.disabled && setActiveTab(item.id)}
      disabled={item.disabled}
      className={`
        flex items-center gap-2 font-medium text-sm
        ${variantClasses[variant]}
        ${item.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
      `}
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabpanel-${item.id}`}
    >
      {item.icon && <span>{item.icon}</span>}
      <span>{item.label}</span>
      {item.badge !== undefined && (
        <span className="bg-neutral-700 text-neutral-300 text-xs px-2 py-0.5 rounded-full">
          {item.badge}
        </span>
      )}
    </button>
  );
};

export interface TabPanelProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

export const TabPanel: React.FC<TabPanelProps> = ({ id, children, className = "" }) => {
  const { activeTab } = useContext(TabsContext)!;
  const isActive = activeTab === id;

  if (!isActive) return null;

  return (
    <div
      id={`tabpanel-${id}`}
      role="tabpanel"
      className={`animate-fade-in ${className}`}
    >
      {children}
    </div>
  );
};
