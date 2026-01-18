import React, { useEffect, useState } from "react";
import { fetchNui } from "../../utils/fetchNui";
import { useVisibility } from "../../providers/VisibilityProvider";
import type {
  DashboardStats,
  Warrant,
  Citizen,
  Vehicle,
  Incident,
  User,
  Department,
  Report,
  ReportType,
  LinkedEntity,
  Evidence,
  CriminalRecord,
  Weapon,
  InvestigationCase,
  VehicleRecord
} from "../../types";
import { serviceConfigs, type ServiceConfig } from "../../config/serviceConfig";
import { getPermissions } from "../../config/permissions";
import { formatDate } from "../../utils/dateUtils";
import UnitManagement from "../units/UnitManagement";
import SharedNotes from "./SharedNotes";
import ReportsSystem from "./ReportsSystem";
import CriminalRecords from "./CriminalRecords";
import Investigations from "./Investigations";

// --- COMPOSANTS UI INTERNES ---

// NavItem will be defined inside component to access config

const StatCard = ({ label, value, color, icon, trend }: any) => (
  <div className="bg-neutral-800/50 border border-neutral-700 p-4 rounded-lg flex flex-col items-start shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] group">
    <div className="flex items-center justify-between w-full mb-2">
      <span className="text-neutral-400 text-[10px] uppercase font-bold tracking-wider">{label}</span>
      {icon && <div className="text-neutral-600 group-hover:text-neutral-400 transition-colors">{icon}</div>}
    </div>
    <div className="flex items-baseline gap-2">
      <span className={`text-3xl font-bold ${color}`}>{value}</span>
      {trend && (
        <span className={`text-xs flex items-center gap-1 ${trend > 0 ? "text-green-400" : "text-red-400"}`}>
          {trend > 0 ? "↑" : "↓"} {Math.abs(trend)}%
        </span>
      )}
    </div>
  </div>
);

// --- SERVICE DASHBOARD COMPONENT ---

interface ServiceDashboardProps {
  user: User;
  department: Department;
  onBackToServices?: () => void;
  onLogout?: () => void;
}

const ServiceDashboard: React.FC<ServiceDashboardProps> = ({
  user,
  department,
  onBackToServices,
  onLogout
}) => {
  const { visible, setVisible } = useVisibility();
  const config: ServiceConfig = serviceConfigs[department];
  const permissions = getPermissions(department);

  // NavItem component with service color
  const NavItem = ({ icon, label, active, onClick, badge }: any) => {
    // Map primary color to Tailwind class
    const colorMap: Record<string, string> = {
      blue: "blue-500",
      purple: "purple-500",
      red: "red-500",
      green: "green-500",
      yellow: "yellow-500",
      gray: "gray-500"
    };
    const activeColor = colorMap[config.primaryColor] || "blue-500";
    
    return (
      <button
        onClick={onClick}
        className={`
          w-full flex items-center justify-between gap-3 px-4 py-3 text-sm font-medium 
          transition-all duration-200 border-l-2 relative group
          ${
            active
              ? `bg-gradient-to-r from-neutral-800 to-neutral-800/50 border-${activeColor} text-${activeColor} shadow-lg shadow-${activeColor}/10`
              : "text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200 border-transparent hover:border-neutral-600"
          }
        `}
      >
        <div className="flex items-center gap-3">
          <span className={`transition-transform ${active ? "scale-110" : "group-hover:scale-105"}`}>
            {icon}
          </span>
          <span>{label}</span>
        </div>
        {badge !== undefined && badge > 0 && (
          <span className={`
            px-2 py-0.5 rounded-full text-xs font-bold
            ${active ? `bg-${activeColor}/20 text-${activeColor}` : "bg-neutral-700 text-neutral-400"}
          `}>
            {badge}
          </span>
        )}
        {active && (
          <div className={`absolute right-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-${activeColor} rounded-l-full`} />
        )}
      </button>
    );
  };
  const [activeTab, setActiveTab] = useState("dashboard");
  const [time, setTime] = useState(new Date().toLocaleTimeString());

  // Dashboard State
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    activeUnits: 0,
    pendingCalls: 0,
    activeWarrants: 0,
    reports24h: 0
  });
  const [activeWarrants, setActiveWarrants] = useState<Warrant[]>([]);

  // Citizens State
  const [citizenSearchQuery, setCitizenSearchQuery] = useState("");
  const [citizenSearchResults, setCitizenSearchResults] = useState<Citizen[]>([]);
  const [selectedCitizen, setSelectedCitizen] = useState<Citizen | null>(null);

  // Vehicles State
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState("");
  const [vehicleSearchResults, setVehicleSearchResults] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Incidents State

  // Warrants State
  const [warrants, setWarrants] = useState<Warrant[]>([]);
  const [selectedWarrant, setSelectedWarrant] = useState<Warrant | null>(null);
  const [showWarrantModal, setShowWarrantModal] = useState(false);

  // Form state for incident modal

  // Horloge
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load Dashboard Data
  useEffect(() => {
    if (visible && activeTab === 'dashboard') {
      loadDashboardData();
      const interval = setInterval(loadDashboardData, 30000); // Refresh every 30s
      return () => clearInterval(interval);
    }
  }, [visible, activeTab]);


  // Load Warrants
  useEffect(() => {
    if (visible && activeTab === 'warrants') {
      loadWarrants();
    }
  }, [visible, activeTab]);

  const loadDashboardData = async () => {
    try {
      const stats = await fetchNui<DashboardStats>("getDashboardStats");
      const warrants = await fetchNui<Warrant[]>("getActiveWarrants");

      setDashboardStats(stats);
      setActiveWarrants(warrants);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    }
  };

  const loadIncidents = async () => {
    try {
      const data = await fetchNui<Incident[]>("getIncidents");
      setIncidents(data);
    } catch (error) {
      console.error("Error loading incidents:", error);
    }
  };

  const loadWarrants = async () => {
    try {
      const data = await fetchNui<Warrant[]>("getWarrants");
      setWarrants(data);
    } catch (error) {
      console.error("Error loading warrants:", error);
    }
  };

  const searchCitizens = async () => {
    if (!citizenSearchQuery.trim()) {
      setCitizenSearchResults([]);
      return;
    }
    try {
      const results = await fetchNui<Citizen[]>("searchCitizens", { query: citizenSearchQuery });
      setCitizenSearchResults(results);
    } catch (error) {
      console.error("Error searching citizens:", error);
    }
  };

  const searchVehicles = async () => {
    if (!vehicleSearchQuery.trim()) {
      setVehicleSearchResults([]);
      return;
    }
    try {
      const results = await fetchNui<Vehicle[]>("searchVehicles", { query: vehicleSearchQuery });
      setVehicleSearchResults(results);
    } catch (error) {
      console.error("Error searching vehicles:", error);
    }
  };


  const handleCreateWarrant = async () => {
    setSelectedWarrant(null);
    setShowWarrantModal(true);
  };

  const handleSaveWarrant = async (warrant: Partial<Warrant>) => {
    try {
      if (selectedWarrant) {
        await fetchNui("updateWarrant", { warrant: { ...selectedWarrant, ...warrant } });
      } else {
        await fetchNui("createWarrant", { warrant });
      }
      setShowWarrantModal(false);
      loadWarrants();
      if (activeTab === 'dashboard') loadDashboardData();
    } catch (error) {
      console.error("Error saving warrant:", error);
    }
  };

  const handleDeleteWarrant = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce mandat ?")) return;
    try {
      await fetchNui("deleteWarrant", { id });
      loadWarrants();
      if (activeTab === 'dashboard') loadDashboardData();
    } catch (error) {
      console.error("Error deleting warrant:", error);
    }
  };

  // Gestion des touches clavier (Escape pour fermer, Backspace pour navigation)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!visible) return;

      // Vérifier si on est dans un champ de saisie
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' ||
                     target.tagName === 'TEXTAREA' ||
                     target.contentEditable === 'true';

      if (e.key === "Escape") {
        if (showWarrantModal) {
          setShowWarrantModal(false);
        } else if (selectedCitizen || selectedVehicle || selectedWarrant) {
          setSelectedCitizen(null);
          setSelectedVehicle(null);
          setSelectedWarrant(null);
        } else {
          closeMDT();
        }
      }
      // Backspace pour navigation seulement si pas dans un champ de saisie
      else if (e.key === "Backspace" && !isInput) {
        if (selectedCitizen || selectedVehicle || selectedWarrant) {
          setSelectedCitizen(null);
          setSelectedVehicle(null);
          setSelectedWarrant(null);
        }
      }
    };

    if (visible) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, showWarrantModal, selectedCitizen, selectedVehicle, selectedWarrant]);

  const closeMDT = () => {
    setVisible(false);
    fetchNui("close");
  };

  const handleBackToServices = () => {
    if (onBackToServices) {
      onBackToServices();
    }
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      closeMDT();
    }
  };

  return (
    <div className="w-full max-w-[1600px] h-[85vh] bg-neutral-900 rounded-xl shadow-2xl border border-neutral-700 flex overflow-hidden">
        
        {/* === 1. SIDEBAR (Navigation) === */}
        <div className="w-64 bg-neutral-900 border-r border-neutral-700 flex flex-col flex-shrink-0">
          {/* Logo Zone */}
          <div className="h-16 flex items-center px-6 border-b border-neutral-800">
            <div className={`h-8 w-8 bg-${config.primaryColor}-600 rounded flex items-center justify-center mr-3 font-bold text-white shadow-lg shadow-${config.primaryColor}-900/40`}>
              {config.iconLetter}
            </div>
            <div>
              <h1 className="text-white font-bold tracking-tight text-lg leading-none">{config.shortName}<span className={`text-${config.secondaryColor}`}>{config.brandName.replace(config.shortName, '')}</span></h1>
              <span className="text-[10px] text-neutral-500 uppercase tracking-widest font-semibold">CAD System v3.0</span>
            </div>
          </div>

          {/* Menu */}
          <div className="flex-1 py-6 space-y-1 overflow-y-auto">
            <div className="px-6 pb-2 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Opérations</div>
            
            <NavItem 
              active={activeTab === 'dashboard'} 
              onClick={() => {
                setActiveTab('dashboard');
                setSelectedCitizen(null);
                setSelectedVehicle(null);
                setSelectedWarrant(null);
              }}
              label="Tableau de bord" 
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>} 
            />
            {permissions.canViewCitizens && (
              <NavItem 
                active={activeTab === 'profiles'} 
                onClick={() => {
                  setActiveTab('profiles');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Fichiers Citoyens" 
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>} 
              />
            )}
            {permissions.canViewVehicles && (
              <NavItem 
                active={activeTab === 'vehicles'} 
                onClick={() => {
                  setActiveTab('vehicles');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Véhicules" 
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>} 
              />
            )}
            
            {permissions.canCreateReports && (
              <>
                <div className="px-6 pb-2 pt-6 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Rapports</div>
                <NavItem
                  active={activeTab === 'reports'}
                  onClick={() => {
                    setActiveTab('reports');
                    setSelectedCitizen(null);
                    setSelectedVehicle(null);
                    setSelectedWarrant(null);
                  }}
                  label="Système de Rapports"
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
                />
              </>
            )}

            {permissions.canViewInvestigations && (
              <>
                <div className="px-6 pb-2 pt-6 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Enquêtes</div>
                <NavItem
                  active={activeTab === 'investigations'}
                  onClick={() => {
                    setActiveTab('investigations');
                    setSelectedCitizen(null);
                    setSelectedVehicle(null);
                    setSelectedWarrant(null);
                  }}
                  label="Dossiers d'Enquête"
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
                />
              </>
            )}

            {(permissions.canViewCriminalRecords || permissions.canViewWarrants) && (
              <div className="px-6 pb-2 pt-6 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Base de Données</div>
            )}
            {permissions.canViewCriminalRecords && (
              <NavItem
                active={activeTab === 'criminal_records'}
                onClick={() => {
                  setActiveTab('criminal_records');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Casiers Judiciaires"
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
              />
            )}

            {permissions.canViewWarrants && (
              <NavItem
                active={activeTab === 'warrants'}
                onClick={() => {
                  setActiveTab('warrants');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Mandats & Avis"
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
              />
            )}

            {permissions.canManageUnits && (
              <NavItem
                active={activeTab === 'units'}
                onClick={() => {
                  setActiveTab('units');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Unités"
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
              />
            )}

            {permissions.canViewSharedNotes && (
              <NavItem
                active={activeTab === 'notes'}
                onClick={() => {
                  setActiveTab('notes');
                  setSelectedCitizen(null);
                  setSelectedVehicle(null);
                  setSelectedWarrant(null);
                }}
                label="Notes Partagées"
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>}
              />
            )}

          </div>

          {/* Admin Actions (only for super admins) */}
          {user.isSuperAdmin && (
            <div className="px-4 py-2 space-y-2 border-t border-neutral-700">
              <button
                onClick={handleBackToServices}
                title="Retourner au menu de sélection des services"
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-blue-400 hover:bg-neutral-800/50 rounded transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Services
              </button>
              <button
                onClick={handleLogout}
                title="Se déconnecter complètement (fermera le MDT)"
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-400 hover:bg-neutral-800/50 rounded transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Déconnexion
              </button>
            </div>
          )}

          {/* User Profile Mini */}
          <div className="p-4 bg-neutral-800/30 border-t border-neutral-700">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-neutral-700 flex items-center justify-center text-xs font-bold text-white border border-neutral-600">
                {user.badgeNumber || config.iconLetter}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-sm font-medium text-white truncate">{user.fullName}</div>
                <div className="text-[10px] text-green-400 truncate uppercase font-bold">{user.rankName || 'En Service'}</div>
              </div>
              <button
                onClick={closeMDT}
                title={user.isSuperAdmin ? "Fermer le MDT (rester connecté)" : "Fermer le MDT"}
                className="text-neutral-400 hover:text-red-400 transition p-1 hover:bg-neutral-800 rounded"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              </button>
            </div>
          </div>
        </div>

        {/* === 2. MAIN CONTENT (Zone principale) === */}
        <div className="flex-1 flex flex-col bg-neutral-900/95 relative">
          
          {/* Top Bar */}
          <div className="h-16 border-b border-neutral-700 flex justify-between items-center px-8 bg-neutral-900">
            <div>
              <h2 className="text-xl font-semibold text-white capitalize">{activeTab}</h2>
              <p className="text-xs text-neutral-400">Dernière synchro: {time}</p>
            </div>
            
            <div className="flex items-center gap-3">
              {activeTab === 'warrants' && permissions.canCreateWarrants && (
                <button 
                  onClick={handleCreateWarrant}
                  className="bg-blue-600 hover:bg-blue-500 text-white border-none shadow-lg shadow-blue-900/20 px-4 py-2 rounded text-sm font-medium flex items-center gap-2 transition"
                >
                  <span className="text-lg leading-none mb-0.5">+</span> Nouveau Mandat
                </button>
              )}
            </div>
          </div>

          {/* Dynamic Page Content */}
          <div className="flex-1 p-8 overflow-y-auto bg-neutral-900 text-neutral-200">
            
            {/* DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-fade-in">
                {/* Stats Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    label="Unités Actives"
                    value={dashboardStats.activeUnits.toString()}
                    color="text-white"
                    icon={
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Appels en attente"
                    value={dashboardStats.pendingCalls.toString()}
                    color="text-yellow-400"
                    icon={
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Avis de recherche"
                    value={dashboardStats.activeWarrants.toString()}
                    color="text-red-400"
                    icon={
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Rapports (24h)"
                    value={dashboardStats.reports24h.toString()}
                    color="text-blue-400"
                    icon={
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    }
                  />
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-2 gap-6 h-full">
                  {/* Bolo / Wanted */}
                  <div className="col-span-1 bg-neutral-800/40 border border-neutral-700 rounded-lg p-5">
                    <h3 className="text-white font-medium mb-4">Avis de Recherche (BOLO)</h3>
                    <div className="space-y-3">
                      {activeWarrants.length > 0 ? (
                        activeWarrants.map((warrant) => (
                          <div key={warrant.id} className="bg-red-950/20 border border-red-900/30 p-3 rounded">
                            <div className="text-red-400 text-xs font-bold mb-1">
                              {warrant.priority?.toUpperCase()} • ACTIF
                            </div>
                            <div className="text-white text-sm font-bold">{warrant.citizenName}</div>
                            <div className="text-neutral-400 text-xs mt-1">{warrant.reason}</div>
                          </div>
                        ))
                      ) : (
                        <div className="text-neutral-500 text-sm text-center py-4">Aucun mandat actif</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CITIZENS / PROFILES */}
            {activeTab === 'profiles' && permissions.canViewCitizens && !selectedCitizen && (
              <div className="animate-fade-in max-w-3xl mx-auto">
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-white mb-3 bg-gradient-to-r from-white to-neutral-300 bg-clip-text text-transparent">
                    Base de données Civile
                  </h2>
                  <p className="text-neutral-400">Recherchez un citoyen par son nom, prénom ou numéro de téléphone.</p>
                </div>
                
                <div className="flex gap-3 mb-6">
                  <input 
                    type="text" 
                    className="input-mdt py-4 text-lg flex-1 shadow-lg" 
                    placeholder="Entrez une identité..."
                    value={citizenSearchQuery}
                    onChange={(e) => setCitizenSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchCitizens()}
                  />
                  <button 
                    onClick={searchCitizens}
                    className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white px-8 py-4 rounded-lg font-bold transition-all shadow-lg shadow-blue-900/30 hover:shadow-blue-900/50 hover:scale-105 flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Rechercher
                  </button>
                </div>

                {citizenSearchResults.length > 0 && (
                  <div className="mt-6 space-y-3">
                    {citizenSearchResults.map((citizen) => (
                      <div 
                        key={citizen.id}
                        onClick={() => setSelectedCitizen(citizen)}
                        className="bg-neutral-800/80 border border-neutral-700 rounded-lg p-4 hover:border-blue-500 hover:bg-neutral-800 transition-all duration-200 cursor-pointer group shadow-md hover:shadow-xl hover:scale-[1.01]"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-800 flex items-center justify-center text-white font-bold border-2 border-neutral-600 group-hover:border-blue-500 transition-colors">
                              {citizen.firstName[0]}{citizen.lastName[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-white font-semibold group-hover:text-blue-400 transition-colors">
                                {citizen.firstName} {citizen.lastName}
                              </div>
                              <div className="text-neutral-400 text-sm flex items-center gap-3 mt-1">
                                {citizen.dateOfBirth && (
                                  <span className="flex items-center gap-1">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    {citizen.dateOfBirth}
                                  </span>
                                )}
                                {citizen.phone && (
                                  <span className="flex items-center gap-1">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                    </svg>
                                    {citizen.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {citizen.warrants && citizen.warrants.length > 0 && (
                            <span className="bg-red-900/40 border border-red-700/50 text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-red-900/20">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              {citizen.warrants.length} Mandat{citizen.warrants.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CITIZEN DETAIL VIEW */}
            {activeTab === 'profiles' && permissions.canViewCitizens && selectedCitizen && (
              <div className="animate-fade-in max-w-4xl mx-auto">
                <button 
                  onClick={() => setSelectedCitizen(null)}
                  className="text-blue-400 hover:text-blue-300 mb-4 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  Retour
                </button>
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6">
                  <h2 className="text-2xl font-bold text-white mb-6">{selectedCitizen.firstName} {selectedCitizen.lastName}</h2>
                  
                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Date de naissance</div>
                      <div className="text-white">{selectedCitizen.dateOfBirth || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Téléphone</div>
                      <div className="text-white">{selectedCitizen.phone || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Permis</div>
                      <div className="text-white">{selectedCitizen.license || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Adresse</div>
                      <div className="text-white">{selectedCitizen.address || 'N/A'}</div>
                    </div>
                  </div>

                  {selectedCitizen.notes && (
                    <div className="mb-6">
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Notes</div>
                      <div className="text-white">{selectedCitizen.notes}</div>
                    </div>
                  )}

                  {selectedCitizen.warrants && selectedCitizen.warrants.length > 0 && (
                    <div className="mb-6">
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-2">Mandats actifs</div>
                      <div className="space-y-2">
                        {selectedCitizen.warrants.map((warrant) => (
                          <div key={warrant.id} className="bg-red-950/20 border border-red-900/30 p-3 rounded">
                            <div className="text-red-400 text-sm font-bold mb-1">{warrant.reason}</div>
                            <div className="text-neutral-400 text-xs">Émis le: {warrant.issuedDate}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* VEHICLES */}
            {activeTab === 'vehicles' && permissions.canViewVehicles && !selectedVehicle && (
              <div className="animate-fade-in max-w-2xl mx-auto mt-10">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold text-white mb-2">Base de données Véhicules</h2>
                  <p className="text-neutral-400">Recherchez un véhicule par sa plaque, modèle ou propriétaire.</p>
                </div>
                
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    className="input-mdt py-4 text-lg flex-1" 
                    placeholder="Plaque, modèle ou propriétaire..."
                    value={vehicleSearchQuery}
                    onChange={(e) => setVehicleSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchVehicles()}
                  />
                  <button 
                    onClick={searchVehicles}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-8 rounded font-bold transition shadow-lg shadow-blue-900/20"
                  >
                    Rechercher
                  </button>
                </div>

                {vehicleSearchResults.length > 0 && (
                  <div className="mt-6 space-y-2">
                    {vehicleSearchResults.map((vehicle) => (
                      <div 
                        key={vehicle.id}
                        onClick={() => setSelectedVehicle(vehicle)}
                        className="bg-neutral-800 border border-neutral-700 rounded p-4 hover:border-blue-500 transition cursor-pointer"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="text-white font-medium">{vehicle.plate} - {vehicle.model}</div>
                            <div className="text-neutral-400 text-sm">
                              {vehicle.ownerName || 'Propriétaire inconnu'}
                              {vehicle.stolen && <span className="text-red-400 ml-2">• VOLÉ</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {vehicle.registered && <span className="bg-green-900/30 text-green-400 px-2 py-1 rounded text-xs">Immatriculé</span>}
                            {vehicle.stolen && <span className="bg-red-900/30 text-red-400 px-2 py-1 rounded text-xs">Volé</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* VEHICLE DETAIL VIEW */}
            {activeTab === 'vehicles' && permissions.canViewVehicles && selectedVehicle && (
              <div className="animate-fade-in max-w-4xl mx-auto">
                <button 
                  onClick={() => setSelectedVehicle(null)}
                  className="text-blue-400 hover:text-blue-300 mb-4 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  Retour
                </button>
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6">
                  <h2 className="text-2xl font-bold text-white mb-6">{selectedVehicle.plate}</h2>
                  
                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Modèle</div>
                      <div className="text-white">{selectedVehicle.model}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Marque</div>
                      <div className="text-white">{selectedVehicle.make || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Couleur</div>
                      <div className="text-white">{selectedVehicle.color || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">VIN</div>
                      <div className="text-white">{selectedVehicle.vin || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Propriétaire</div>
                      <div className="text-white">{selectedVehicle.ownerName || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Statut</div>
                      <div className="flex gap-2">
                        {selectedVehicle.registered && <span className="bg-green-900/30 text-green-400 px-2 py-1 rounded text-xs">Immatriculé</span>}
                        {selectedVehicle.insured && <span className="bg-blue-900/30 text-blue-400 px-2 py-1 rounded text-xs">Assuré</span>}
                        {selectedVehicle.stolen && <span className="bg-red-900/30 text-red-400 px-2 py-1 rounded text-xs">Volé</span>}
                      </div>
                    </div>
                  </div>

                  {selectedVehicle.notes && (
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Notes</div>
                      <div className="text-white">{selectedVehicle.notes}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* WARRANTS */}
            {activeTab === 'warrants' && permissions.canViewWarrants && !selectedWarrant && !showWarrantModal && (
              <div className="animate-fade-in">
                <div className="space-y-3">
                  {warrants.length > 0 ? (
                    warrants.map((warrant) => (
                      <div 
                        key={warrant.id}
                        onClick={() => setSelectedWarrant(warrant)}
                        className="bg-neutral-800 border border-neutral-700 rounded p-4 hover:border-blue-500 transition cursor-pointer"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="text-white font-medium mb-2">{warrant.citizenName}</div>
                            <div className="text-neutral-400 text-sm mb-1">{warrant.reason}</div>
                            <div className="text-neutral-500 text-xs">
                              Émis par {warrant.issuedBy} • {new Date(warrant.issuedDate).toLocaleString()}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 items-end">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              warrant.status === 'active' ? 'bg-red-900/30 text-red-400' :
                              'bg-neutral-700/30 text-neutral-400'
                            }`}>{warrant.status}</span>
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              warrant.priority === 'high' ? 'bg-red-900/30 text-red-400' :
                              warrant.priority === 'medium' ? 'bg-orange-900/30 text-orange-400' :
                              'bg-neutral-700/30 text-neutral-400'
                            }`}>{warrant.priority}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-neutral-500">
                      <svg className="w-16 h-16 mx-auto mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <p>Aucun mandat enregistré</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* WARRANT DETAIL VIEW */}
            {activeTab === 'warrants' && permissions.canViewWarrants && selectedWarrant && !showWarrantModal && (
              <div className="animate-fade-in max-w-4xl mx-auto">
                <button 
                  onClick={() => setSelectedWarrant(null)}
                  className="text-blue-400 hover:text-blue-300 mb-4 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  Retour
                </button>
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-6">
                    <h2 className="text-2xl font-bold text-white">{selectedWarrant.citizenName}</h2>
                    <div className="flex gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        selectedWarrant.status === 'active' ? 'bg-red-900/30 text-red-400' :
                        'bg-neutral-700/30 text-neutral-400'
                      }`}>{selectedWarrant.status}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <div>
                      <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Raison</div>
                      <div className="text-white">{selectedWarrant.reason}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Émis par</div>
                        <div className="text-white">{selectedWarrant.issuedBy}</div>
                      </div>
                      <div>
                        <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Date d'émission</div>
                        <div className="text-white">{formatDate(selectedWarrant.issuedDate, "datetime")}</div>
                      </div>
                      <div>
                        <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Priorité</div>
                        <div className="text-white">{selectedWarrant.priority}</div>
                      </div>
                    </div>
                    {selectedWarrant.notes && (
                      <div>
                        <div className="text-neutral-400 text-xs uppercase font-bold mb-1">Notes</div>
                        <div className="text-white">{selectedWarrant.notes}</div>
                      </div>
                    )}
                    <div className="flex gap-3 pt-4 border-t border-neutral-700">
                      <button
                        onClick={() => handleDeleteWarrant(selectedWarrant.id)}
                        className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded text-sm font-medium transition"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* UNITS */}
            {activeTab === 'units' && permissions.canManageUnits && (
              <UnitManagement department={department} userId={user.id} />
            )}

            {/* REPORTS SYSTEM */}
            {activeTab === 'reports' && permissions.canCreateReports && (
              <ReportsSystem department={department} user={user} />
            )}

            {/* INVESTIGATIONS */}
            {activeTab === 'investigations' && permissions.canViewInvestigations && (
              <Investigations department={department} user={user} />
            )}

            {/* CRIMINAL RECORDS */}
            {activeTab === 'criminal_records' && permissions.canViewCriminalRecords && (
              <CriminalRecords department={department} />
            )}

            {/* SHARED NOTES */}
            {activeTab === 'notes' && permissions.canViewSharedNotes && (
              <SharedNotes department={department} userId={user.id} userName={user.fullName} />
            )}



            {/* WARRANT MODAL FORM */}
            {showWarrantModal && (
              <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] animate-fade-in">
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                  <h2 className="text-2xl font-bold text-white mb-6">
                    {selectedWarrant ? "Modifier le mandat" : "Nouveau Mandat"}
                  </h2>
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.target as HTMLFormElement);
                    handleSaveWarrant({
                      citizenId: formData.get('citizenId') as string,
                      citizenName: formData.get('citizenName') as string,
                      reason: formData.get('reason') as string,
                      priority: formData.get('priority') as any,
                      notes: formData.get('notes') as string,
                    });
                  }}>
                    <div className="space-y-4">
                      <div>
                        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Nom du citoyen *</label>
                        <input 
                          type="text" 
                          name="citizenName" 
                          defaultValue={selectedWarrant?.citizenName || ""}
                          className="input-mdt" 
                          placeholder="Nom complet" 
                          required 
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">ID Citoyen</label>
                        <input 
                          type="text" 
                          name="citizenId" 
                          defaultValue={selectedWarrant?.citizenId || ""}
                          className="input-mdt" 
                          placeholder="ID (optionnel)" 
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Raison *</label>
                        <input 
                          type="text" 
                          name="reason" 
                          defaultValue={selectedWarrant?.reason || ""}
                          className="input-mdt" 
                          placeholder="Raison du mandat" 
                          required 
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Priorité</label>
                        <select name="priority" defaultValue={selectedWarrant?.priority || "medium"} className="input-mdt">
                          <option value="low">Faible</option>
                          <option value="medium">Moyenne</option>
                          <option value="high">Élevée</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Notes</label>
                        <textarea 
                          name="notes" 
                          defaultValue={selectedWarrant?.notes || ""}
                          rows={3}
                          className="input-mdt" 
                          placeholder="Notes additionnelles..."
                        />
                      </div>
                      <div className="flex gap-3 pt-4 border-t border-neutral-700">
                        <button 
                          type="submit"
                          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded text-sm font-medium transition"
                        >
                          Enregistrer
                        </button>
                        <button 
                          type="button"
                          onClick={() => setShowWarrantModal(false)}
                          className="bg-neutral-700 hover:bg-neutral-600 text-white px-6 py-2 rounded text-sm font-medium transition"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default ServiceDashboard;
