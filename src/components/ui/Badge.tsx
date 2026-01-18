import React from "react";

export type BadgeVariant = "default" | "success" | "error" | "warning" | "info";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  size = "md",
  className = "",
  dot = false,
}) => {
  const variantClasses = {
    default: "bg-neutral-700 text-neutral-200 border-neutral-600",
    success: "bg-green-900/30 text-green-400 border-green-700/50",
    error: "bg-red-900/30 text-red-400 border-red-700/50",
    warning: "bg-yellow-900/30 text-yellow-400 border-yellow-700/50",
    info: "bg-blue-900/30 text-blue-400 border-blue-700/50",
  };

  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5",
    md: "text-xs px-2 py-1",
    lg: "text-sm px-2.5 py-1.5",
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 font-medium rounded border
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            variant === "default"
              ? "bg-neutral-400"
              : variant === "success"
              ? "bg-green-400"
              : variant === "error"
              ? "bg-red-400"
              : variant === "warning"
              ? "bg-yellow-400"
              : "bg-blue-400"
          }`}
        />
      )}
      {children}
    </span>
  );
};
