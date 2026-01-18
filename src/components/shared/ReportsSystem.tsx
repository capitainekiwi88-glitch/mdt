import React, { useState, useEffect } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { Report, ReportType, LinkedEntity, Evidence, CriminalRecord, Weapon, InvestigationCase, Department, Citizen, Vehicle, Charge, MedicalReport, AdministrativeReport } from "../../types";
import { getPermissions } from "../../config/permissions";
import { useToastContext } from "../../contexts/ToastContext";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SkeletonList } from "../ui/Skeleton";
import { EmptyState } from "../ui/EmptyState";
import { ReportViewer } from "./ReportViewer";
import { formatDate } from "../../utils/dateUtils";

interface ReportsSystemProps {
  department: Department;
  user: any;
}

const ReportsSystem: React.FC<ReportsSystemProps> = ({ department, user }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState<ReportType | null>(null);
  const [reportForm, setReportForm] = useState<any>({});
  const [linkedEntities, setLinkedEntities] = useState<LinkedEntity[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<ReportType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);

  // Available citizens, vehicles, weapons for linking
  const [availableCitizens, setAvailableCitizens] = useState<Citizen[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [availableWeapons, setAvailableWeapons] = useState<Weapon[]>([]);

  const permissions = getPermissions(department);
  const { success, error: showError } = useToastContext();

  useEffect(() => {
    loadReports();
    loadAvailableEntities();
  }, [department]);

  const loadReports = async () => {
    try {
      const data = await fetchNui<Report[]>("getReports", { department });
      setReports(data || []);
    } catch (error) {
      console.error("Error loading reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableEntities = async () => {
    try {
      const [citizens, vehicles, weapons] = await Promise.all([
        fetchNui<Citizen[]>("getCitizens", {}),
        fetchNui<Vehicle[]>("getVehicles", {}),
        fetchNui<Weapon[]>("getWeapons", {})
      ]);

      setAvailableCitizens(citizens || []);
      setAvailableVehicles(vehicles || []);
      setAvailableWeapons(weapons || []);
    } catch (error) {
      console.error("Error loading entities:", error);
    }
  };

  // Get report types available for current department using permissions
  const getReportTypes = (): { value: ReportType; label: string; description: string; icon: string }[] => {
    const reportTypeConfigs: Record<ReportType, { label: string; description: string; icon: string }> = {
      'arrest': { label: 'Rapport d\'arrestation', description: 'Documenter une arrestation avec charges', icon: '🔗' },
      'incident': { label: 'Rapport d\'incident', description: 'Signaler un incident ou événement', icon: '🚨' },
      'complaint': { label: 'Dossier de plainte', description: 'Enregistrer une plainte avec preuves', icon: '📝' },
      'case_file': { label: 'Dossier d\'enquête', description: 'Dossier complet avec preuves et images', icon: '📁' },
      'medical': { label: 'Rapport médical', description: 'Documenter une consultation ou intervention médicale', icon: '🏥' },
      'administrative': { label: 'Document administratif', description: 'Licences, permis, certificats', icon: '📋' }
    };

    return permissions.availableReportTypes.map(type => ({
      value: type,
      ...reportTypeConfigs[type]
    }));
  };

  const handleCreateReport = (type: ReportType) => {
    setSelectedReportType(type);
    setReportForm(getInitialFormData(type));
    setLinkedEntities([]);
    setEvidence([]);
    setShowReportModal(true);
  };

  const getInitialFormData = (type: ReportType) => {
    const base = {
      department,
      reportingOfficer: user.fullName,
      reportingOfficerId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    switch (type) {
      case 'arrest':
        return {
          ...base,
          type: 'arrest',
          arrestDate: new Date().toISOString().split('T')[0],
          charges: [],
          bailAmount: 0,
          status: 'active'
        };
      case 'incident':
        return {
          ...base,
          type: 'incident',
          code: '',
          priority: 'medium',
          status: 'active'
        };
      case 'complaint':
        return {
          ...base,
          type: 'complaint',
          status: 'pending'
        };
      case 'case_file':
        return {
          ...base,
          type: 'case_file',
          charges: [],
          status: 'open',
          arrestMade: false
        };
      case 'medical':
        return {
          ...base,
          type: 'medical',
          visitDate: new Date().toISOString().split('T')[0],
          status: 'active',
          followUpRequired: false
        };
      case 'administrative':
        return {
          ...base,
          type: 'administrative',
          documentType: 'license',
          issueDate: new Date().toISOString().split('T')[0],
          status: 'pending'
        };
      default:
        return base;
    }
  };

  const addLinkedEntity = (type: 'citizen' | 'vehicle' | 'weapon', id: string, role: string) => {
    let name = '';
    let entity: any = null;

    switch (type) {
      case 'citizen':
        entity = availableCitizens.find(c => c.id === id);
        name = entity ? `${entity.firstName} ${entity.lastName}` : 'Inconnu';
        break;
      case 'vehicle':
        entity = availableVehicles.find(v => v.id === id);
        name = entity ? `${entity.make} ${entity.model} (${entity.plate})` : 'Inconnu';
        break;
      case 'weapon':
        entity = availableWeapons.find(w => w.id === id);
        name = entity ? `${entity.type} ${entity.model} (${entity.serialNumber})` : 'Inconnu';
        break;
    }

    if (entity && !linkedEntities.find(le => le.id === id && le.type === type)) {
      setLinkedEntities(prev => [...prev, { type, id, name, role }]);
    }
  };

  const removeLinkedEntity = (index: number) => {
    setLinkedEntities(prev => prev.filter((_, i) => i !== index));
  };

  const addEvidence = (type: 'image' | 'document' | 'note', title: string, content: string) => {
    const newEvidence: Evidence = {
      id: Date.now().toString(),
      type,
      title,
      content,
      uploadedBy: user.fullName,
      uploadedAt: new Date().toISOString()
    };
    setEvidence(prev => [...prev, newEvidence]);
  };

  const handleSaveReport = async () => {
    try {
      // Validation basique
      if (!reportForm.title?.trim()) {
        showError("Le titre est requis");
        return;
      }

      const reportData = {
        ...reportForm,
        linkedEntities,
        evidence,
        updatedAt: new Date().toISOString()
      };

      if (selectedReportType === 'arrest') {
        await fetchNui("createArrestReport", { report: reportData });
      } else if (selectedReportType === 'incident') {
        await fetchNui("createIncidentReport", { report: reportData });
      } else if (selectedReportType === 'complaint') {
        await fetchNui("createComplaintReport", { report: reportData });
      } else if (selectedReportType === 'case_file') {
        await fetchNui("createCaseFile", { report: reportData });
      } else if (selectedReportType === 'medical') {
        await fetchNui("createMedicalReport", { report: reportData });
      } else if (selectedReportType === 'administrative') {
        await fetchNui("createAdministrativeReport", { report: reportData });
      }

      success("Rapport créé avec succès");
      setShowReportModal(false);
      loadReports();
    } catch (err) {
      console.error("Error saving report:", err);
      showError("Erreur lors de la création du rapport");
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    setReportToDelete(reportId);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!reportToDelete) return;
    
    try {
      // TODO: Implémenter la suppression côté client
      success("Rapport supprimé avec succès");
      setShowDeleteConfirm(false);
      setReportToDelete(null);
      loadReports();
    } catch (err) {
      showError("Erreur lors de la suppression du rapport");
    }
  };

  const getReportIcon = (type: ReportType) => {
    switch (type) {
      case 'arrest': return '🔗';
      case 'incident': return '🚨';
      case 'complaint': return '📝';
      case 'case_file': return '📁';
      case 'medical': return '🏥';
      case 'administrative': return '📋';
      default: return '📄';
    }
  };

  const getReportColor = (type: ReportType) => {
    switch (type) {
      case 'arrest': return 'bg-red-900/30 text-red-400 border-red-900/50';
      case 'incident': return 'bg-blue-900/30 text-blue-400 border-blue-900/50';
      case 'complaint': return 'bg-yellow-900/30 text-yellow-400 border-yellow-900/50';
      case 'case_file': return 'bg-purple-900/30 text-purple-400 border-purple-900/50';
      case 'medical': return 'bg-green-900/30 text-green-400 border-green-900/50';
      case 'administrative': return 'bg-cyan-900/30 text-cyan-400 border-cyan-900/50';
      default: return 'bg-neutral-700/30 text-neutral-400 border-neutral-700/50';
    }
  };

  // Filter reports
  const filteredReports = reports.filter(report => {
    const matchesType = filterType === 'all' || report.type === filterType;
    const matchesSearch = !searchQuery || 
      report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (report.type === 'medical' && (report as MedicalReport).patientName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (report.type === 'administrative' && (report as AdministrativeReport).citizenName?.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonList count={6} />
      </div>
    );
  }

  if (!permissions.canCreateReports && reports.length === 0) {
    return (
      <div className="text-center py-12 text-neutral-500">
        <div className="text-4xl mb-4">📋</div>
        <p>Votre département n'a pas accès au système de rapports</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Système de Rapports</h2>
          <p className="text-neutral-400 text-sm">Créez et gérez vos rapports spécialisés</p>
        </div>
        {permissions.canCreateReports && (
          <div className="flex flex-wrap gap-2">
            {getReportTypes().map((reportType) => (
              <button
                key={reportType.value}
                onClick={() => handleCreateReport(reportType.value)}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-lg shadow-blue-900/20 hover:shadow-blue-900/40 flex items-center gap-2"
                title={reportType.description}
              >
                <span>{reportType.icon}</span>
                <span>+ {reportType.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filters and Search */}
      {(reports.length > 0 || searchQuery) && (
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un rapport..."
              className="input-mdt w-full"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                filterType === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
              }`}
            >
              Tous
            </button>
            {permissions.availableReportTypes.map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                  filterType === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                }`}
              >
                <span>{getReportIcon(type)}</span>
                <span className="capitalize">{type}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Reports List */}
      {filteredReports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              onClick={() => setSelectedReport(report)}
              className={`bg-neutral-800 border rounded-lg p-4 hover:scale-[1.02] transition-all duration-200 cursor-pointer group ${getReportColor(report.type)}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl flex-shrink-0 group-hover:scale-110 transition-transform">{getReportIcon(report.type)}</span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold truncate group-hover:text-blue-400 transition-colors">{report.title}</h3>
                  <p className="text-neutral-400 text-xs mt-1">
                    {formatDate(report.createdAt, "datetime")}
                  </p>
                  {report.type === 'medical' && (
                    <p className="text-neutral-300 text-xs mt-1">
                      Patient: {(report as MedicalReport).patientName}
                    </p>
                  )}
                  {report.type === 'administrative' && (
                    <p className="text-neutral-300 text-xs mt-1">
                      Citoyen: {(report as AdministrativeReport).citizenName}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getReportColor(report.type)}`}>
                      {report.type}
                    </span>
                    {report.status && (
                      <span className={`px-2 py-1 rounded text-xs ${
                        report.status === 'active' || report.status === 'open' ? 'bg-green-900/30 text-green-400' :
                        report.status === 'closed' || report.status === 'completed' ? 'bg-neutral-700/30 text-neutral-400' :
                        'bg-yellow-900/30 text-yellow-400'
                      }`}>
                        {report.status}
                      </span>
                    )}
                    {(report.linkedEntities?.length || 0) > 0 && (
                      <span className="text-neutral-500 text-xs">
                        {(report.linkedEntities?.length || 0)} entité{(report.linkedEntities?.length || 0) > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteReport(report.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-300 p-1"
                  title="Supprimer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="📄"
          title={searchQuery || filterType !== 'all' ? 'Aucun rapport trouvé' : 'Aucun rapport créé'}
          description={permissions.canCreateReports && !searchQuery && filterType === 'all' ? "Cliquez sur un type de rapport pour commencer" : undefined}
        />
      )}

      {/* Report Viewer Modal */}
      {selectedReport && (
        <ReportViewer
          report={selectedReport}
          isOpen={!!selectedReport}
          onClose={() => setSelectedReport(null)}
          canEdit={permissions.canCreateReports}
          canDelete={permissions.canCreateReports}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setReportToDelete(null);
        }}
        onConfirm={confirmDelete}
        title="Supprimer le rapport"
        message="Êtes-vous sûr de vouloir supprimer ce rapport ? Cette action est irréversible."
        confirmText="Supprimer"
        cancelText="Annuler"
        variant="danger"
      />

      {/* Report Creation Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
          <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              Nouveau {getReportTypes().find(rt => rt.value === selectedReportType)?.label}
            </h2>

            <ReportForm
              reportType={selectedReportType!}
              formData={reportForm}
              setFormData={setReportForm}
              linkedEntities={linkedEntities}
              onAddEntity={addLinkedEntity}
              onRemoveEntity={removeLinkedEntity}
              evidence={evidence}
              onAddEvidence={addEvidence}
              availableCitizens={availableCitizens}
              availableVehicles={availableVehicles}
              availableWeapons={availableWeapons}
            />

            <div className="flex gap-3 pt-6 border-t border-neutral-700">
              <button
                onClick={handleSaveReport}
                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded text-sm font-medium transition"
              >
                Enregistrer le rapport
              </button>
              <button
                onClick={() => setShowReportModal(false)}
                className="bg-neutral-700 hover:bg-neutral-600 text-white px-6 py-2 rounded text-sm font-medium transition"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Report Form Component
interface ReportFormProps {
  reportType: ReportType;
  formData: any;
  setFormData: (data: any) => void;
  linkedEntities: LinkedEntity[];
  onAddEntity: (type: 'citizen' | 'vehicle' | 'weapon', id: string, role: string) => void;
  onRemoveEntity: (index: number) => void;
  evidence: Evidence[];
  onAddEvidence: (type: 'image' | 'document' | 'note', title: string, content: string) => void;
  availableCitizens: Citizen[];
  availableVehicles: Vehicle[];
  availableWeapons: Weapon[];
}

const ReportForm: React.FC<ReportFormProps> = ({
  reportType,
  formData,
  setFormData,
  linkedEntities,
  onAddEntity,
  onRemoveEntity,
  evidence,
  onAddEvidence,
  availableCitizens,
  availableVehicles,
  availableWeapons
}) => {
  const [showEntitySelector, setShowEntitySelector] = useState(false);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);

  const updateFormData = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Titre *</label>
          <input
            type="text"
            value={formData.title || ''}
            onChange={(e) => updateFormData('title', e.target.value)}
            className="input-mdt w-full"
            placeholder="Titre du rapport"
            required
          />
        </div>

        {reportType === 'incident' && (
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Code</label>
            <input
              type="text"
              value={formData.code || ''}
              onChange={(e) => updateFormData('code', e.target.value)}
              className="input-mdt w-full"
              placeholder="10-31, etc."
            />
          </div>
        )}

        {reportType === 'arrest' && (
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date d'arrestation</label>
            <input
              type="date"
              value={formData.arrestDate || ''}
              onChange={(e) => updateFormData('arrestDate', e.target.value)}
              className="input-mdt w-full"
            />
          </div>
        )}
      </div>

      {/* Location */}
      <div>
        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Localisation *</label>
        <input
          type="text"
          value={formData.location || ''}
          onChange={(e) => updateFormData('location', e.target.value)}
          className="input-mdt w-full"
          placeholder="Adresse ou lieu"
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Description</label>
        <textarea
          value={formData.description || ''}
          onChange={(e) => updateFormData('description', e.target.value)}
          rows={4}
          className="input-mdt w-full"
          placeholder="Description détaillée..."
        />
      </div>

      {/* Specific fields based on report type */}
      {reportType === 'arrest' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Montant de caution</label>
              <input
                type="number"
                value={formData.bailAmount || ''}
                onChange={(e) => updateFormData('bailAmount', parseInt(e.target.value) || 0)}
                className="input-mdt w-full"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date d'audience</label>
              <input
                type="date"
                value={formData.courtDate || ''}
                onChange={(e) => updateFormData('courtDate', e.target.value)}
                className="input-mdt w-full"
              />
            </div>
          </div>
        </div>
      )}

      {reportType === 'medical' && (
        <div className="space-y-4 border-t border-neutral-700 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Patient *</label>
              <select
                value={formData.patientId || ''}
                onChange={(e) => {
                  const citizen = availableCitizens.find(c => c.id === e.target.value);
                  updateFormData('patientId', e.target.value);
                  updateFormData('patientName', citizen ? `${citizen.firstName} ${citizen.lastName}` : '');
                }}
                className="input-mdt w-full"
                required
              >
                <option value="">Sélectionner un patient...</option>
                {availableCitizens.map((citizen) => (
                  <option key={citizen.id} value={citizen.id}>
                    {citizen.firstName} {citizen.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date de consultation</label>
              <input
                type="date"
                value={formData.visitDate || ''}
                onChange={(e) => updateFormData('visitDate', e.target.value)}
                className="input-mdt w-full"
              />
            </div>
          </div>
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Motif de consultation</label>
            <input
              type="text"
              value={formData.chiefComplaint || ''}
              onChange={(e) => updateFormData('chiefComplaint', e.target.value)}
              className="input-mdt w-full"
              placeholder="Raison de la visite..."
            />
          </div>
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Diagnostic</label>
            <input
              type="text"
              value={formData.diagnosis || ''}
              onChange={(e) => updateFormData('diagnosis', e.target.value)}
              className="input-mdt w-full"
              placeholder="Diagnostic..."
            />
          </div>
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Traitement</label>
            <textarea
              value={formData.treatment || ''}
              onChange={(e) => updateFormData('treatment', e.target.value)}
              rows={3}
              className="input-mdt w-full"
              placeholder="Traitement prescrit..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.followUpRequired || false}
                  onChange={(e) => updateFormData('followUpRequired', e.target.checked)}
                  className="rounded"
                />
                <span className="text-neutral-300 text-sm">Suivi requis</span>
              </label>
            </div>
            {formData.followUpRequired && (
              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date de suivi</label>
                <input
                  type="date"
                  value={formData.followUpDate || ''}
                  onChange={(e) => updateFormData('followUpDate', e.target.value)}
                  className="input-mdt w-full"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {reportType === 'administrative' && (
        <div className="space-y-4 border-t border-neutral-700 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Type de document *</label>
              <select
                value={formData.documentType || 'license'}
                onChange={(e) => updateFormData('documentType', e.target.value)}
                className="input-mdt w-full"
                required
              >
                <option value="license">Permis / Licence</option>
                <option value="permit">Autorisation</option>
                <option value="registration">Enregistrement</option>
                <option value="certificate">Certificat</option>
                <option value="other">Autre</option>
              </select>
            </div>
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Citoyen *</label>
              <select
                value={formData.citizenId || ''}
                onChange={(e) => {
                  const citizen = availableCitizens.find(c => c.id === e.target.value);
                  updateFormData('citizenId', e.target.value);
                  updateFormData('citizenName', citizen ? `${citizen.firstName} ${citizen.lastName}` : '');
                }}
                className="input-mdt w-full"
                required
              >
                <option value="">Sélectionner un citoyen...</option>
                {availableCitizens.map((citizen) => (
                  <option key={citizen.id} value={citizen.id}>
                    {citizen.firstName} {citizen.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date d'émission</label>
              <input
                type="date"
                value={formData.issueDate || ''}
                onChange={(e) => updateFormData('issueDate', e.target.value)}
                className="input-mdt w-full"
              />
            </div>
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date d'expiration</label>
              <input
                type="date"
                value={formData.expiryDate || ''}
                onChange={(e) => updateFormData('expiryDate', e.target.value)}
                className="input-mdt w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Priority and Status */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Priorité</label>
          <select
            value={formData.priority || 'medium'}
            onChange={(e) => updateFormData('priority', e.target.value)}
            className="input-mdt w-full"
          >
            <option value="low">Faible</option>
            <option value="medium">Moyenne</option>
            <option value="high">Élevée</option>
            <option value="urgent">Urgente</option>
          </select>
        </div>
        <div>
          <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Statut</label>
          <select
            value={formData.status || 'active'}
            onChange={(e) => updateFormData('status', e.target.value)}
            className="input-mdt w-full"
          >
            {reportType === 'arrest' && (
              <>
                <option value="active">Actif</option>
                <option value="processed">Traité</option>
                <option value="dismissed">Rejeté</option>
              </>
            )}
            {reportType === 'incident' && (
              <>
                <option value="active">Actif</option>
                <option value="resolved">Résolu</option>
                <option value="closed">Fermé</option>
              </>
            )}
            {reportType === 'complaint' && (
              <>
                <option value="pending">En attente</option>
                <option value="investigating">Enquête</option>
                <option value="resolved">Résolu</option>
                <option value="dismissed">Rejeté</option>
              </>
            )}
            {reportType === 'case_file' && (
              <>
                <option value="open">Ouvert</option>
                <option value="closed">Fermé</option>
                <option value="transferred">Transféré</option>
              </>
            )}
            {reportType === 'medical' && (
              <>
                <option value="active">En cours</option>
                <option value="completed">Terminé</option>
                <option value="archived">Archivé</option>
              </>
            )}
            {reportType === 'administrative' && (
              <>
                <option value="pending">En attente</option>
                <option value="approved">Approuvé</option>
                <option value="rejected">Rejeté</option>
                <option value="expired">Expiré</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Linked Entities */}
      <div className="border-t border-neutral-700 pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-white">Entités liées</h3>
          <button
            onClick={() => setShowEntitySelector(true)}
            className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-sm"
          >
            + Ajouter
          </button>
        </div>

        <div className="space-y-2">
          {linkedEntities.map((entity, index) => (
            <div key={index} className="bg-neutral-700 border border-neutral-600 rounded p-3 flex justify-between items-center">
              <div>
                <span className="text-white font-medium">{entity.name}</span>
                <span className="text-neutral-400 text-sm ml-2">({entity.role})</span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  entity.type === 'citizen' ? 'bg-blue-900/30 text-blue-400' :
                  entity.type === 'vehicle' ? 'bg-yellow-900/30 text-yellow-400' :
                  'bg-red-900/30 text-red-400'
                }`}>
                  {entity.type}
                </span>
              </div>
              <button
                onClick={() => onRemoveEntity(index)}
                className="text-red-400 hover:text-red-300"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Evidence */}
      <div className="border-t border-neutral-700 pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-white">Preuves & Documents</h3>
          <button
            onClick={() => setShowEvidenceModal(true)}
            className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-1 rounded text-sm"
          >
            + Ajouter
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {evidence.map((item) => (
            <div key={item.id} className="bg-neutral-700 border border-neutral-600 rounded p-3">
              <div className="flex items-start gap-3">
                <span className="text-xl">
                  {item.type === 'image' ? '🖼️' : item.type === 'document' ? '📄' : '📝'}
                </span>
                <div className="flex-1">
                  <div className="text-white font-medium text-sm">{item.title}</div>
                  <div className="text-neutral-400 text-xs">
                    {new Date(item.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Entity Selector Modal */}
      {showEntitySelector && (
        <EntitySelectorModal
          availableCitizens={availableCitizens}
          availableVehicles={availableVehicles}
          availableWeapons={availableWeapons}
          onAddEntity={onAddEntity}
          onClose={() => setShowEntitySelector(false)}
        />
      )}

      {/* Evidence Modal */}
      {showEvidenceModal && (
        <EvidenceModal
          onAddEvidence={onAddEvidence}
          onClose={() => setShowEvidenceModal(false)}
        />
      )}
    </div>
  );
};

// Entity Selector Modal
const EntitySelectorModal: React.FC<{
  availableCitizens: Citizen[];
  availableVehicles: Vehicle[];
  availableWeapons: Weapon[];
  onAddEntity: (type: 'citizen' | 'vehicle' | 'weapon', id: string, role: string) => void;
  onClose: () => void;
}> = ({ availableCitizens, availableVehicles, availableWeapons, onAddEntity, onClose }) => {
  const [selectedType, setSelectedType] = useState<'citizen' | 'vehicle' | 'weapon'>('citizen');
  const [selectedId, setSelectedId] = useState('');
  const [role, setRole] = useState('');

  const getEntities = () => {
    switch (selectedType) {
      case 'citizen': return availableCitizens;
      case 'vehicle': return availableVehicles;
      case 'weapon': return availableWeapons;
      default: return [];
    }
  };

  const getEntityName = (entity: any) => {
    if (selectedType === 'citizen') return `${entity.firstName} ${entity.lastName}`;
    if (selectedType === 'vehicle') return `${entity.make} ${entity.model} (${entity.plate})`;
    if (selectedType === 'weapon') return `${entity.type} ${entity.model} (${entity.serialNumber})`;
    return '';
  };

  const handleAdd = () => {
    if (selectedId && role) {
      onAddEntity(selectedType, selectedId, role);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[70]">
      <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-96">
        <h3 className="text-lg font-bold text-white mb-4">Lier une entité</h3>

        <div className="space-y-4">
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              className="input-mdt w-full"
            >
              <option value="citizen">Citoyen</option>
              <option value="vehicle">Véhicule</option>
              <option value="weapon">Arme</option>
            </select>
          </div>

          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Entité</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="input-mdt w-full"
            >
              <option value="">Sélectionner...</option>
              {getEntities().map((entity) => (
                <option key={entity.id} value={entity.id}>
                  {getEntityName(entity)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Rôle</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="input-mdt w-full"
            >
              <option value="">Sélectionner un rôle...</option>
              <option value="arrested">Arrêté</option>
              <option value="involved">Impliqué</option>
              <option value="complainant">Plaignant</option>
              <option value="victim">Victime</option>
              <option value="witness">Témoin</option>
              <option value="owner">Propriétaire</option>
              <option value="suspect">Suspect</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleAdd}
              disabled={!selectedId || !role}
              className="bg-green-600 hover:bg-green-500 disabled:bg-gray-600 text-white px-4 py-2 rounded flex-1"
            >
              Lier
            </button>
            <button
              onClick={onClose}
              className="bg-neutral-700 hover:bg-neutral-600 text-white px-4 py-2 rounded flex-1"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Evidence Modal
const EvidenceModal: React.FC<{
  onAddEvidence: (type: 'image' | 'document' | 'note', title: string, content: string) => void;
  onClose: () => void;
}> = ({ onAddEvidence, onClose }) => {
  const [type, setType] = useState<'image' | 'document' | 'note'>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleAdd = () => {
    if (title && content) {
      onAddEvidence(type, title, content);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[70]">
      <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-96">
        <h3 className="text-lg font-bold text-white mb-4">Ajouter une preuve</h3>

        <div className="space-y-4">
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="input-mdt w-full"
            >
              <option value="note">Note</option>
              <option value="image">Image</option>
              <option value="document">Document</option>
            </select>
          </div>

          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Titre</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-mdt w-full"
              placeholder="Titre de la preuve"
            />
          </div>

          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Contenu</label>
            {type === 'note' ? (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                className="input-mdt w-full"
                placeholder="Contenu de la note..."
              />
            ) : (
              <input
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="input-mdt w-full"
                placeholder={type === 'image' ? 'URL de l\'image' : 'URL du document'}
              />
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleAdd}
              disabled={!title || !content}
              className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-600 text-white px-4 py-2 rounded flex-1"
            >
              Ajouter
            </button>
            <button
              onClick={onClose}
              className="bg-neutral-700 hover:bg-neutral-600 text-white px-4 py-2 rounded flex-1"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsSystem;