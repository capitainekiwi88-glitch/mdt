import React from "react";
import { useVisibility } from "../../providers/VisibilityProvider";
import type { User, Department } from "../../types";
import ServiceDashboard from "../shared/ServiceDashboard";

interface LSPDDashboardProps {
  user: User;
  department: Department;
  onBackToServices?: () => void;
  onLogout?: () => void;
}

const LSPDDashboard: React.FC<LSPDDashboardProps> = ({
  user,
  department,
  onBackToServices,
  onLogout
}) => {
  const { visible } = useVisibility();

  if (!visible) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm p-6 animate-fade-in font-sans select-none z-[40]">
      <ServiceDashboard
        user={user}
        department={department}
        onBackToServices={onBackToServices}
        onLogout={onLogout}
      />
    </div>
  );
};

export default LSPDDashboard;
