import React from "react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  className?: string;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  separator = (
    <svg className="w-4 h-4 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  ),
  className = "",
}) => {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex items-center gap-2 text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const Component = item.href || item.onClick ? "a" : "span";

          return (
            <li key={index} className="flex items-center gap-2">
              {index > 0 && <span className="text-neutral-500">{separator}</span>}
              <Component
                href={item.href}
                onClick={item.onClick}
                className={`
                  ${isLast ? "text-white font-medium" : "text-neutral-400 hover:text-white"}
                  ${item.href || item.onClick ? "cursor-pointer transition-colors" : ""}
                `}
                aria-current={isLast ? "page" : undefined}
              >
                {item.label}
              </Component>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
