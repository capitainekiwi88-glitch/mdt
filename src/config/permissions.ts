import type { Department, ReportType } from "../types";

/**
 * Système de permissions par département
 * Définit ce que chaque département peut faire dans le MDT
 */

export interface DepartmentPermissions {
  // Rapports disponibles
  canCreateReports: boolean;
  availableReportTypes: ReportType[];
  
  // Fonctionnalités spécifiques
  canCreateArrestReports: boolean;
  canCreateMedicalReports: boolean;
  canCreateAdministrativeReports: boolean;
  canCreateInvestigationReports: boolean;
  
  // Gestion des citoyens
  canViewCitizens: boolean;
  canCreateCitizens: boolean;
  canEditCitizens: boolean;
  canAddCharges: boolean;
  
  // Gestion des véhicules
  canViewVehicles: boolean;
  canCreateVehicles: boolean;
  canEditVehicles: boolean;
  canMarkStolen: boolean;
  
  // Mandats et avis
  canViewWarrants: boolean;
  canCreateWarrants: boolean;
  canEditWarrants: boolean;
  canDeleteWarrants: boolean;
  
  // Casiers judiciaires
  canViewCriminalRecords: boolean;
  canEditCriminalRecords: boolean;
  
  // Enquêtes
  canViewInvestigations: boolean;
  canCreateInvestigations: boolean;
  canEditInvestigations: boolean;
  
  // Unités
  canManageUnits: boolean;
  
  // Notes partagées
  canViewSharedNotes: boolean;
  canCreateSharedNotes: boolean;
  
  // Accès aux données d'autres départements
  canViewCrossDepartmentData: boolean;
}

export const departmentPermissions: Record<Department, DepartmentPermissions> = {
  // LSPD - Police Department
  lspd: {
    canCreateReports: true,
    availableReportTypes: ['arrest', 'incident', 'complaint', 'case_file'] as ReportType[],
    canCreateArrestReports: true,
    canCreateMedicalReports: false,
    canCreateAdministrativeReports: false,
    canCreateInvestigationReports: true,
    
    canViewCitizens: true,
    canCreateCitizens: true,
    canEditCitizens: true,
    canAddCharges: true,
    
    canViewVehicles: true,
    canCreateVehicles: true,
    canEditVehicles: true,
    canMarkStolen: true,
    
    canViewWarrants: true,
    canCreateWarrants: true,
    canEditWarrants: true,
    canDeleteWarrants: true,
    
    canViewCriminalRecords: true,
    canEditCriminalRecords: true,
    
    canViewInvestigations: true,
    canCreateInvestigations: true,
    canEditInvestigations: true,
    
    canManageUnits: true,
    
    canViewSharedNotes: true,
    canCreateSharedNotes: true,
    
    canViewCrossDepartmentData: true, // Peut voir les données médicales en cas d'urgence
  },
  
  // FIB - Federal Investigation Bureau
  fib: {
    canCreateReports: true,
    availableReportTypes: ['incident', 'case_file'] as ReportType[],
    canCreateArrestReports: false,
    canCreateMedicalReports: false,
    canCreateAdministrativeReports: false,
    canCreateInvestigationReports: true,
    
    canViewCitizens: true,
    canCreateCitizens: true,
    canEditCitizens: true,
    canAddCharges: false, // Pas de charges directes, seulement enquêtes
    
    canViewVehicles: true,
    canCreateVehicles: true,
    canEditVehicles: true,
    canMarkStolen: true,
    
    canViewWarrants: true,
    canCreateWarrants: true,
    canEditWarrants: true,
    canDeleteWarrants: true,
    
    canViewCriminalRecords: true,
    canEditCriminalRecords: true,
    
    canViewInvestigations: true,
    canCreateInvestigations: true,
    canEditInvestigations: true,
    
    canManageUnits: true,
    
    canViewSharedNotes: true,
    canCreateSharedNotes: true,
    
    canViewCrossDepartmentData: true,
  },
  
  // LSFD - Fire Department
  lsfd: {
    canCreateReports: true,
    availableReportTypes: ['incident', 'medical'] as ReportType[],
    canCreateArrestReports: false,
    canCreateMedicalReports: true, // Rapports d'intervention médicale
    canCreateAdministrativeReports: false,
    canCreateInvestigationReports: false,
    
    canViewCitizens: true,
    canCreateCitizens: false,
    canEditCitizens: false,
    canAddCharges: false,
    
    canViewVehicles: true,
    canCreateVehicles: false,
    canEditVehicles: false,
    canMarkStolen: false,
    
    canViewWarrants: false,
    canCreateWarrants: false,
    canEditWarrants: false,
    canDeleteWarrants: false,
    
    canViewCriminalRecords: false,
    canEditCriminalRecords: false,
    
    canViewInvestigations: false,
    canCreateInvestigations: false,
    canEditInvestigations: false,
    
    canManageUnits: true,
    
    canViewSharedNotes: true,
    canCreateSharedNotes: true,
    
    canViewCrossDepartmentData: true, // Pour coordonner avec LSPDH
  },
  
  // LSDPH - Department of Public Health
  lsdph: {
    canCreateReports: true,
    availableReportTypes: ['medical', 'complaint'] as ReportType[], // Rapports médicaux uniquement
    canCreateArrestReports: false,
    canCreateMedicalReports: true,
    canCreateAdministrativeReports: false,
    canCreateInvestigationReports: false,
    
    canViewCitizens: true,
    canCreateCitizens: true, // Pour créer des dossiers patients
    canEditCitizens: true,
    canAddCharges: false,
    
    canViewVehicles: false,
    canCreateVehicles: false,
    canEditVehicles: false,
    canMarkStolen: false,
    
    canViewWarrants: false,
    canCreateWarrants: false,
    canEditWarrants: false,
    canDeleteWarrants: false,
    
    canViewCriminalRecords: false,
    canEditCriminalRecords: false,
    
    canViewInvestigations: false,
    canCreateInvestigations: false,
    canEditInvestigations: false,
    
    canManageUnits: true, // Unités médicales
    
    canViewSharedNotes: true,
    canCreateSharedNotes: true,
    
    canViewCrossDepartmentData: true, // Pour voir les données LSPD si nécessaire médicalement
  },
  
  // GOV - Gouvernement / Mairie
  gov: {
    canCreateReports: true, // La mairie crée des documents administratifs
    availableReportTypes: ['administrative'] as ReportType[],
    canCreateArrestReports: false,
    canCreateMedicalReports: false,
    canCreateAdministrativeReports: true, // Documents administratifs uniquement
    canCreateInvestigationReports: false,
    
    canViewCitizens: true, // Pour les registres civils
    canCreateCitizens: true, // Enregistrement civil
    canEditCitizens: true, // Mise à jour des registres
    canAddCharges: false,
    
    canViewVehicles: true, // Pour les immatriculations
    canCreateVehicles: true, // Enregistrement de véhicules
    canEditVehicles: true,
    canMarkStolen: false,
    
    canViewWarrants: false,
    canCreateWarrants: false,
    canEditWarrants: false,
    canDeleteWarrants: false,
    
    canViewCriminalRecords: false,
    canEditCriminalRecords: false,
    
    canViewInvestigations: false,
    canCreateInvestigations: false,
    canEditInvestigations: false,
    
    canManageUnits: false,
    
    canViewSharedNotes: true, // Pour voir les annonces publiques
    canCreateSharedNotes: true, // Annonces gouvernementales
    
    canViewCrossDepartmentData: false, // Pas d'accès aux données policières/médicales
  },
  
  // ADMIN - Super Admin
  admin: {
    canCreateReports: true,
    availableReportTypes: ['arrest', 'incident', 'complaint', 'case_file', 'medical', 'administrative'] as ReportType[],
    canCreateArrestReports: true,
    canCreateMedicalReports: true,
    canCreateAdministrativeReports: true,
    canCreateInvestigationReports: true,
    
    canViewCitizens: true,
    canCreateCitizens: true,
    canEditCitizens: true,
    canAddCharges: true,
    
    canViewVehicles: true,
    canCreateVehicles: true,
    canEditVehicles: true,
    canMarkStolen: true,
    
    canViewWarrants: true,
    canCreateWarrants: true,
    canEditWarrants: true,
    canDeleteWarrants: true,
    
    canViewCriminalRecords: true,
    canEditCriminalRecords: true,
    
    canViewInvestigations: true,
    canCreateInvestigations: true,
    canEditInvestigations: true,
    
    canManageUnits: true,
    
    canViewSharedNotes: true,
    canCreateSharedNotes: true,
    
    canViewCrossDepartmentData: true,
  },
};

/**
 * Vérifie si un département a une permission spécifique
 */
export function hasPermission(
  department: Department,
  permission: keyof DepartmentPermissions
): boolean | ReportType[] {
  const deptPerms = departmentPermissions[department];
  if (!deptPerms) return false;
  
  // Special handling for availableReportTypes
  if (permission === 'availableReportTypes') {
    return deptPerms.availableReportTypes;
  }
  
  const value = deptPerms[permission];
  return typeof value === 'boolean' ? value : false;
}

/**
 * Obtient les permissions d'un département
 */
export function getPermissions(department: Department): DepartmentPermissions {
  return departmentPermissions[department] ?? departmentPermissions.admin;
}
