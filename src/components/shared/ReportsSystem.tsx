import React, { useState, useEffect } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { Report, ReportType, LinkedEntity, Evidence, CriminalRecord, Weapon, InvestigationCase, Department, Citizen, Vehicle, Charge } from "../../types";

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

  // Available citizens, vehicles, weapons for linking
  const [availableCitizens, setAvailableCitizens] = useState<Citizen[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [availableWeapons, setAvailableWeapons] = useState<Weapon[]>([]);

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

  // Get report types available for current department
  const getReportTypes = (): { value: ReportType; label: string; description: string }[] => {
    switch (department) {
      case 'lspd':
        return [
          { value: 'arrest', label: 'Rapport d\'arrestation', description: 'Documenter une arrestation' },
          { value: 'incident', label: 'Rapport d\'incident', description: 'Signaler un incident' },
          { value: 'complaint', label: 'Dossier de plainte', description: 'Enregistrer une plainte avec preuves' },
          { value: 'case_file', label: 'Dossier d\'arrestation', description: 'Dossier complet avec preuves et images' }
        ];
      case 'fib':
        return [
          { value: 'incident', label: 'Rapport d\'enquête', description: 'Documenter une enquête fédérale' },
          { value: 'case_file', label: 'Dossier fédéral', description: 'Dossier d\'enquête fédéral' }
        ];
      case 'lsfd':
        return [
          { value: 'incident', label: 'Rapport médical', description: 'Intervention médicale' },
          { value: 'complaint', label: 'Rapport d\'accident', description: 'Accident ou urgence' }
        ];
      case 'lsdph':
        return [
          { value: 'incident', label: 'Rapport médical', description: 'Soins et interventions' },
          { value: 'complaint', label: 'Plainte patient', description: 'Réclamation patient' }
        ];
      default:
        return [{ value: 'incident', label: 'Rapport', description: 'Rapport générique' }];
    }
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
      }

      setShowReportModal(false);
      loadReports();
    } catch (error) {
      console.error("Error saving report:", error);
    }
  };

  const getReportIcon = (type: ReportType) => {
    switch (type) {
      case 'arrest': return '🔗';
      case 'incident': return '🚨';
      case 'complaint': return '📝';
      case 'case_file': return '📁';
      default: return '📄';
    }
  };

  if (loading) {
    return <div className="text-center py-8">Chargement des rapports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Système de Rapports</h2>
          <p className="text-neutral-400 text-sm">Créez et gérez vos rapports spécialisés</p>
        </div>
        <div className="flex gap-2">
          {getReportTypes().map((reportType) => (
            <button
              key={reportType.value}
              onClick={() => handleCreateReport(reportType.value)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm transition"
              title={reportType.description}
            >
              + {reportType.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((report) => (
          <div key={report.id} className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-neutral-500 transition">
            <div className="flex items-start gap-3">
              <span className="text-2xl">{getReportIcon(report.type)}</span>
              <div className="flex-1">
                <h3 className="text-white font-medium">{report.title}</h3>
                <p className="text-neutral-400 text-sm mt-1">
                  {new Date(report.createdAt).toLocaleDateString()}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`px-2 py-1 rounded text-xs ${
                    report.type === 'arrest' ? 'bg-red-900/30 text-red-400' :
                    report.type === 'incident' ? 'bg-blue-900/30 text-blue-400' :
                    report.type === 'complaint' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-purple-900/30 text-purple-400'
                  }`}>
                    {report.type}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {reports.length === 0 && (
        <div className="text-center py-12 text-neutral-500">
          <div className="text-4xl mb-4">📄</div>
          <p>Aucun rapport créé</p>
          <p className="text-sm">Cliquez sur un type de rapport pour commencer</p>
        </div>
      )}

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