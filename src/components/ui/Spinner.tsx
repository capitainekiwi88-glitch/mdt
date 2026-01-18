import React from "react";

export interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  color?: "primary" | "white" | "neutral";
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = "md",
  color = "primary",
  className = "",
}) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };

  const colorClasses = {
    primary: "text-blue-600",
    white: "text-white",
    neutral: "text-neutral-400",
  };

  return (
    <svg
      className={`animate-spin ${sizeClasses[size]} ${colorClasses[color]} ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      role="status"
      aria-label="Chargement..."
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
};

export const LoadingOverlay: React.FC<{ message?: string }> = ({ message = "Chargement..." }) => (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9998] flex items-center justify-center">
    <div className="bg-neutral-900 border border-neutral-700 rounded-lg p-6 flex flex-col items-center gap-4">
      <Spinner size="lg" />
      <p className="text-neutral-300 text-sm">{message}</p>
    </div>
  </div>
);
