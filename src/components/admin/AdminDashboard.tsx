import React, { useState } from "react";
import type { Department } from "../../types";
import AccessRequests from "./AccessRequests";

// Debug dev
// debugData([{ action: "setVisible", data: true }]);

// Debug dev
// debugData([{ action: "setVisible", data: true }]);

interface AdminDashboardProps {
  onSelectService: (department: Department) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onSelectService }) => {
  const [activeTab, setActiveTab] = useState<"services" | "access">("services");

  const services: { id: Department; name: string; icon: string; color: string; description: string }[] = [
    {
      id: "lspd",
      name: "Los Santos Police Department",
      icon: "🚔",
      color: "blue",
      description: "Système de gestion policière et judiciaire"
    },
    {
      id: "fib",
      name: "Federal Investigation Bureau",
      icon: "🕵️",
      color: "purple",
      description: "Système d'investigation fédérale"
    },
    {
      id: "lsfd",
      name: "Los Santos Fire Department",
      icon: "🚒",
      color: "red",
      description: "Système de gestion des pompiers"
    },
    {
      id: "lsdph",
      name: "Department of Public Health",
      icon: "🏥",
      color: "green",
      description: "Système de gestion de la santé publique"
    },
    {
      id: "gov",
      name: "Gouvernement de Los Santos",
      icon: "🏛️",
      color: "yellow",
      description: "Système administratif gouvernemental"
    }
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-neutral-700 p-6 bg-neutral-900">
        <h1 className="text-2xl font-bold text-white mb-2">Tableau de Bord Super Admin</h1>
        <p className="text-neutral-400">Gestion multi-services et accès</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-neutral-700 flex bg-neutral-900">
        <button
          onClick={() => setActiveTab("services")}
          className={`px-6 py-4 font-medium transition ${
            activeTab === "services"
              ? "text-blue-400 border-b-2 border-blue-400 bg-neutral-800"
              : "text-neutral-400 hover:text-neutral-200"
          }`}
        >
          Accès Services
        </button>
        <button
          onClick={() => setActiveTab("access")}
          className={`px-6 py-4 font-medium transition ${
            activeTab === "access"
              ? "text-blue-400 border-b-2 border-blue-400 bg-neutral-800"
              : "text-neutral-400 hover:text-neutral-200"
          }`}
        >
          Demandes d'Accès
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        {activeTab === "services" && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-white mb-2">Sélectionnez un service</h2>
              <p className="text-neutral-400 text-sm">Cliquez sur un service pour accéder à son MDT</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((service) => (
                <button
                  key={service.id}
                  onClick={() => onSelectService(service.id)}
                  className={`bg-neutral-800 border-2 border-neutral-700 hover:border-${service.color}-500 rounded-lg p-6 text-left transition-all group`}
                >
                  <div className="flex items-start gap-4">
                    <div className="text-4xl">{service.icon}</div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-white mb-1 group-hover:text-blue-400 transition">
                        {service.name}
                      </h3>
                      <p className="text-neutral-400 text-sm">{service.description}</p>
                    </div>
                    <svg
                      className="w-5 h-5 text-neutral-400 group-hover:text-blue-400 transition"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "access" && <AccessRequests />}
      </div>
    </div>
  );
};

export default AdminDashboard;
