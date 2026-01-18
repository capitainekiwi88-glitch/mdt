export type Department = 'lspd' | 'lsdph' | 'lsfd' | 'fib' | 'gov' | 'admin';

export interface User {
  id: string;
  username: string;
  password: string; // Hashé en production
  fullName: string;
  badgeNumber?: string;
  department: Department;
  rank: number; // 0 = Cadet, 10 = Lead
  rankName?: string;
  avatar?: string;
  isSuperAdmin: boolean;
  canManageAccess: boolean; // Peut gérer les demandes d'accès
  createdAt: string;
  lastLogin?: string;
}

export interface AccessRequest {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  requestDate: string;
  targetDepartment: Department;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedDate?: string;
  reviewNotes?: string;
}

// MDT Types
export interface Citizen {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone?: string;
  license?: string;
  address?: string;
  notes?: string;
  charges?: Charge[];
  warrants?: Warrant[];
  createdAt: string;
  updatedAt: string;
}

export interface Charge {
  id: string;
  citizenId: string;
  description: string;
  code: string;
  fine?: number;
  jailTime?: number;
  date: string;
  officer: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  model: string;
  make?: string;
  color?: string;
  vin?: string;
  ownerId?: string;
  ownerName?: string;
  registered?: boolean;
  insured?: boolean;
  stolen?: boolean;
  notes?: string;
  createdAt: string;
}

export interface Incident {
  id: string;
  type: string; // 10-31, 10-80, etc.
  code?: string;
  title: string;
  description: string;
  location: string;
  officer: string;
  officerId: string;
  status: 'active' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  involvedCitizens?: string[]; // Citizen IDs
  involvedVehicles?: string[]; // Vehicle IDs
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface Warrant {
  id: string;
  citizenId: string;
  citizenName: string;
  reason: string;
  issuedBy: string;
  issuedDate: string;
  status: 'active' | 'served' | 'expired';
  priority: 'low' | 'medium' | 'high';
  notes?: string;
}

export interface ActiveUnit {
  id: string;
  unitNumber: string;
  officerName: string;
  status: 'available' | 'busy' | 'off-duty';
  location?: string;
  callId?: string;
}

export interface DashboardStats {
  activeUnits: number;
  pendingCalls: number;
  activeWarrants: number;
  reports24h: number;
}

// Unit Management Types
export interface Unit {
  id: string;
  name: string;
  department: Department;
  leaderId?: string;
  leaderName?: string;
  members: UnitMember[];
  status: 'active' | 'inactive' | 'standby';
  location?: string;
  assignedCalls?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UnitMember {
  userId: string;
  fullName: string;
  badgeNumber?: string;
  rank: string;
  status: 'available' | 'busy' | 'off-duty' | 'en-route';
  location?: string;
  lastActivity: string;
}

// Weapons system
export interface Weapon {
  id: string;
  serialNumber: string;
  type: string; // pistol, rifle, shotgun, etc.
  model: string;
  ownerId: string;
  ownerName: string;
  registered: boolean;
  stolen: boolean;
  lastSeenLocation?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Enhanced citizen with criminal record
export interface CriminalRecord {
  citizenId: string;
  status: 'clean' | 'wanted' | 'deceased';
  photo?: string;
  notes: string;
  licenses: {
    driver: boolean;
    weapon: boolean;
    helicopter: boolean;
    airplane: boolean;
  };
  linkedReports: string[]; // Report IDs
  linkedCases: string[]; // Case IDs
  wantedLevel?: number;
  lastUpdated: string;
}

// Report types
export type ReportType = 'arrest' | 'incident' | 'complaint' | 'case_file' | 'medical' | 'administrative';

// Linked entities
export interface LinkedEntity {
  type: 'citizen' | 'vehicle' | 'weapon';
  id: string;
  name: string;
  role: string; // arrested, involved, complainant, victim, owner, etc.
}

// Evidence/attachments
export interface Evidence {
  id: string;
  type: 'image' | 'document' | 'note';
  title: string;
  content: string; // URL for images, text for notes
  uploadedBy: string;
  uploadedAt: string;
}

// Investigation case
export interface InvestigationCase {
  id: string;
  title: string;
  description: string;
  department: Department;
  leadInvestigator: string;
  status: 'open' | 'closed' | 'suspended';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  tags: string[];
  sharedWith: Department[];
  linkedEntities: LinkedEntity[];
  evidence: Evidence[];
  notes: InvestigationNote[];
  linkedReports: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InvestigationNote {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  type: 'note' | 'evidence' | 'update';
}

// Enhanced reports
export interface ArrestReport {
  id: string;
  type: 'arrest';
  title: string;
  arrestDate: string;
  location: string;
  arrestingOfficer: string;
  arrestingOfficerId: string;
  charges: Charge[];
  bailAmount?: number;
  courtDate?: string;
  linkedEntities: LinkedEntity[];
  evidence: Evidence[];
  notes: string;
  department: Department;
  status: 'active' | 'processed' | 'dismissed';
  createdAt: string;
  updatedAt: string;
}

export interface IncidentReport {
  id: string;
  type: 'incident';
  code: string; // 10-31, etc.
  title: string;
  description: string;
  location: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'active' | 'resolved' | 'closed';
  reportingOfficer: string;
  reportingOfficerId: string;
  linkedEntities: LinkedEntity[];
  evidence: Evidence[];
  department: Department;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintReport {
  id: string;
  type: 'complaint';
  title: string;
  complainantId: string;
  complainantName: string;
  accusedId?: string;
  accusedName?: string;
  description: string;
  evidence: Evidence[]; // Can include images
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  assignedOfficer?: string;
  department: Department;
  createdAt: string;
  updatedAt: string;
}

export interface CaseFile {
  id: string;
  type: 'case_file';
  title: string;
  suspectId: string;
  suspectName: string;
  charges: Charge[];
  evidence: Evidence[]; // Includes images, documents
  investigationNotes: string;
  status: 'open' | 'closed' | 'transferred';
  leadDetective: string;
  department: Department;
  arrestMade: boolean;
  courtOutcome?: string;
  createdAt: string;
  updatedAt: string;
}

// Medical Report (for LSDPH and LSFD)
export interface MedicalReport {
  id: string;
  type: 'medical';
  title: string;
  patientId: string;
  patientName: string;
  medicalRecordNumber?: string;
  visitDate: string;
  location: string;
  chiefComplaint: string;
  diagnosis: string;
  treatment: string;
  medications?: string[];
  vitalSigns?: {
    bloodPressure?: string;
    heartRate?: number;
    temperature?: number;
    oxygenSaturation?: number;
  };
  attendingPhysician: string;
  attendingPhysicianId: string;
  linkedEntities: LinkedEntity[];
  evidence: Evidence[]; // Medical images, test results
  notes: string;
  department: Department;
  status: 'active' | 'completed' | 'archived';
  followUpRequired: boolean;
  followUpDate?: string;
  createdAt: string;
  updatedAt: string;
}

// Administrative Report (for Government)
export interface AdministrativeReport {
  id: string;
  type: 'administrative';
  title: string;
  documentType: 'license' | 'permit' | 'registration' | 'certificate' | 'other';
  citizenId: string;
  citizenName: string;
  description: string;
  issueDate: string;
  expiryDate?: string;
  issuingOfficer: string;
  issuingOfficerId: string;
  linkedEntities: LinkedEntity[];
  evidence: Evidence[]; // Documents, forms
  notes: string;
  department: Department;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  createdAt: string;
  updatedAt: string;
}

// Union type for all reports
export type Report = ArrestReport | IncidentReport | ComplaintReport | CaseFile | MedicalReport | AdministrativeReport;

// Vehicle record (criminal history for vehicles)
export interface VehicleRecord {
  vehicleId: string;
  stolen: boolean;
  wanted: boolean;
  insuranceValid: boolean;
  registrationValid: boolean;
  linkedReports: string[];
  notes: string;
  lastUpdated: string;
}

// Additional features types
export interface SharedNote {
  id: string;
  title: string;
  content: string;
  author: string;
  authorId: string;
  department: Department;
  sharedWith: Department[]; // Departments that can see this note
  createdAt: string;
  updatedAt: string;
}