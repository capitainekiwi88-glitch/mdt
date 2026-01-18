import React, { useState } from "react";
import { debugData } from "../utils/debugData";
import { useVisibility } from "../providers/VisibilityProvider";
import type { User, Department } from "../types";
import Login from "./auth/Login";
import AdminDashboard from "./admin/AdminDashboard";
import LSPDDashboard from "./lspd/LSPDDashboard";

// Debug dev
debugData([{ action: "setVisible", data: true }]);

const App: React.FC = () => {
  const { visible, setVisible } = useVisibility();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedService, setSelectedService] = useState<Department | null>(null);

  const handleBackToServices = () => {
    if (currentUser?.isSuperAdmin) {
      setSelectedService("admin");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedService(null);
    setVisible(false);
  };

  // If not visible, don't render anything
  if (!visible) return null;

  // If not logged in, show login
  if (!currentUser) {
    return <Login onLoginSuccess={(user) => {
      setCurrentUser(user);
      if (user.isSuperAdmin) {
        setSelectedService("admin");
      } else {
        setSelectedService(user.department);
      }
    }} />;
  }

  // If super admin, show admin dashboard
  if (currentUser.isSuperAdmin && selectedService === "admin") {
    return (
      <div className="fixed inset-0 bg-neutral-900">
        <AdminDashboard
          onSelectService={(dept) => setSelectedService(dept)}
        />
      </div>
    );
  }

  // Route to service dashboard based on user's department or selected service
  const activeDepartment = selectedService || currentUser.department;

  // For now, all services use the same LSPDDashboard component (which uses ServiceDashboard)
  // In the future, you can create specific dashboards for each service
  if (activeDepartment === "lspd" || activeDepartment === "fib" || activeDepartment === "lsfd" || activeDepartment === "lsdph" || activeDepartment === "gov") {
    return (
      <LSPDDashboard
        user={currentUser}
        department={activeDepartment}
        onBackToServices={currentUser?.isSuperAdmin ? handleBackToServices : undefined}
        onLogout={handleLogout}
      />
    );
  }

  // Fallback
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black">
      <div className="text-white">Service non disponible</div>
    </div>
  );
};

export default App;
