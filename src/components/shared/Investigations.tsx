import React, { useState, useEffect } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { InvestigationCase, InvestigationNote, LinkedEntity, Evidence, Department, Citizen, Report } from "../../types";

interface InvestigationsProps {
  department: string;
  user: any;
}

const Investigations: React.FC<InvestigationsProps> = ({ department, user }) => {
  const [cases, setCases] = useState<InvestigationCase[]>([]);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState<InvestigationCase | null>(null);
  const [caseForm, setCaseForm] = useState<any>({});
  const [availableCitizens, setAvailableCitizens] = useState<Citizen[]>([]);
  const [availableReports, setAvailableReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCases();
    loadAvailableData();
  }, [department]);

  const loadCases = async () => {
    try {
      const data = await fetchNui<InvestigationCase[]>("getInvestigationCases", { department });
      setCases(data || []);
    } catch (error) {
      console.error("Error loading investigation cases:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableData = async () => {
    try {
      const [citizens, reports] = await Promise.all([
        fetchNui<Citizen[]>("getCitizens", {}),
        fetchNui<Report[]>("getReports", { department })
      ]);
      setAvailableCitizens(citizens || []);
      setAvailableReports(reports || []);
    } catch (error) {
      console.error("Error loading available data:", error);
    }
  };

  const handleCreateCase = () => {
    setSelectedCase(null);
    setCaseForm({
      title: '',
      description: '',
      department,
      leadInvestigator: user.fullName,
      status: 'open',
      priority: 'medium',
      tags: [],
      sharedWith: [],
      linkedEntities: [],
      evidence: [],
      notes: [],
      linkedReports: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setShowCaseModal(true);
  };

  const handleEditCase = (case_: InvestigationCase) => {
    setSelectedCase(case_);
    setCaseForm({ ...case_ });
    setShowCaseModal(true);
  };

  const handleSaveCase = async () => {
    try {
      const caseData = { ...caseForm, updatedAt: new Date().toISOString() };

      if (selectedCase) {
        await fetchNui("updateInvestigationCase", { case: caseData });
      } else {
        await fetchNui("createInvestigationCase", { case: caseData });
      }

      setShowCaseModal(false);
      loadCases();
    } catch (error) {
      console.error("Error saving investigation case:", error);
    }
  };

  const addNote = async (content: string, type: 'note' | 'evidence' | 'update' = 'note') => {
    if (!selectedCase) return;

    const note: InvestigationNote = {
      id: Date.now().toString(),
      author: user.fullName,
      content,
      timestamp: new Date().toISOString(),
      type
    };

    const updatedNotes = [...selectedCase.notes, note];
    const updatedCase = { ...selectedCase, notes: updatedNotes };

    try {
      await fetchNui("updateInvestigationCase", { case: updatedCase });
      setSelectedCase(updatedCase);
      loadCases();
    } catch (error) {
      console.error("Error adding note:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-green-500';
      case 'closed': return 'bg-red-500';
      case 'suspended': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-green-900/30 text-green-400';
      case 'medium': return 'bg-yellow-900/30 text-yellow-400';
      case 'high': return 'bg-orange-900/30 text-orange-400';
      case 'urgent': return 'bg-red-900/30 text-red-400';
      default: return 'bg-gray-900/30 text-gray-400';
    }
  };

  if (loading) {
    return <div className="text-center py-8">Chargement des enquêtes...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Enquêtes & Investigations</h2>
          <p className="text-neutral-400 text-sm">Gérez vos dossiers d'enquête complexes</p>
        </div>
        <button
          onClick={handleCreateCase}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded flex items-center gap-2 transition"
        >
          + Nouvelle Enquête
        </button>
      </div>

      {/* Cases List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cases.map((case_) => (
          <div
            key={case_.id}
            className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-neutral-500 transition cursor-pointer"
            onClick={() => handleEditCase(case_)}
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-white font-medium flex-1">{case_.title}</h3>
              <div className={`w-3 h-3 rounded-full ${getStatusColor(case_.status)}`}></div>
            </div>

            <p className="text-neutral-400 text-sm mb-3 line-clamp-2">
              {case_.description}
            </p>

            <div className="flex items-center justify-between">
              <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(case_.priority)}`}>
                {case_.priority}
              </span>
              <span className="text-neutral-500 text-xs">
                {case_.notes.length} note(s)
              </span>
            </div>

            {case_.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {case_.tags.slice(0, 3).map((tag, index) => (
                  <span key={index} className="bg-neutral-700 text-neutral-300 text-xs px-2 py-1 rounded">
                    {tag}
                  </span>
                ))}
                {case_.tags.length > 3 && (
                  <span className="text-neutral-500 text-xs">+{case_.tags.length - 3}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {cases.length === 0 && (
        <div className="text-center py-12 text-neutral-500">
          <div className="text-4xl mb-4">🔍</div>
          <p>Aucune enquête en cours</p>
          <p className="text-sm">Cliquez sur "Nouvelle Enquête" pour commencer</p>
        </div>
      )}

      {/* Case Modal */}
      {showCaseModal && (
        <InvestigationCaseModal
          case_={selectedCase}
          caseForm={caseForm}
          setCaseForm={setCaseForm}
          availableCitizens={availableCitizens}
          availableReports={availableReports}
          user={user}
          onSave={handleSaveCase}
          onClose={() => setShowCaseModal(false)}
          onAddNote={addNote}
        />
      )}
    </div>
  );
};

// Investigation Case Modal
interface InvestigationCaseModalProps {
  case_: InvestigationCase | null;
  caseForm: any;
  setCaseForm: (form: any) => void;
  availableCitizens: Citizen[];
  availableReports: Report[];
  user: any;
  onSave: () => void;
  onClose: () => void;
  onAddNote: (content: string, type?: 'note' | 'evidence' | 'update') => void;
}

const InvestigationCaseModal: React.FC<InvestigationCaseModalProps> = ({
  case_,
  caseForm,
  setCaseForm,
  availableCitizens,
  availableReports,
  user,
  onSave,
  onClose,
  onAddNote
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'notes' | 'evidence' | 'links'>('details');
  const [newNote, setNewNote] = useState('');
  const [newTag, setNewTag] = useState('');

  const updateForm = (field: string, value: any) => {
    setCaseForm((prev: any) => ({ ...prev, [field]: value }));
  };

  const addTag = () => {
    if (newTag.trim() && !caseForm.tags.includes(newTag.trim())) {
      updateForm('tags', [...caseForm.tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    updateForm('tags', caseForm.tags.filter((tag: string) => tag !== tagToRemove));
  };

  const addLinkedEntity = (type: 'citizen', id: string, role: string) => {
    const entity = availableCitizens.find(c => c.id === id);
    if (entity && !caseForm.linkedEntities.find((le: LinkedEntity) => le.id === id)) {
      const linkedEntity: LinkedEntity = {
        type,
        id,
        name: `${entity.firstName} ${entity.lastName}`,
        role
      };
      updateForm('linkedEntities', [...caseForm.linkedEntities, linkedEntity]);
    }
  };

  const removeLinkedEntity = (index: number) => {
    updateForm('linkedEntities', caseForm.linkedEntities.filter((_: any, i: number) => i !== index));
  };

  const addLinkedReport = (reportId: string) => {
    if (!caseForm.linkedReports.includes(reportId)) {
      updateForm('linkedReports', [...caseForm.linkedReports, reportId]);
    }
  };

  const removeLinkedReport = (reportId: string) => {
    updateForm('linkedReports', caseForm.linkedReports.filter((id: string) => id !== reportId));
  };

  const handleAddNote = () => {
    if (newNote.trim()) {
      onAddNote(newNote.trim());
      setNewNote('');
    }
  };

  const tabs = [
    { id: 'details', label: 'Détails', icon: '📝' },
    { id: 'notes', label: 'Notes', icon: '📓' },
    { id: 'evidence', label: 'Preuves', icon: '🗂️' },
    { id: 'links', label: 'Liens', icon: '🔗' }
  ];

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
      <div className="bg-neutral-800 border border-neutral-700 rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-neutral-700">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {case_ ? 'Modifier l\'enquête' : 'Nouvelle enquête'}
              </h2>
              <p className="text-neutral-400 mt-1">
                {case_?.id || 'ID généré automatiquement'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={caseForm.status}
                onChange={(e) => updateForm('status', e.target.value)}
                className="input-mdt"
              >
                <option value="open">Ouvert</option>
                <option value="closed">Fermé</option>
                <option value="suspended">Suspendu</option>
              </select>
              <button
                onClick={onSave}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
              >
                Enregistrer
              </button>
              <button
                onClick={onClose}
                className="text-neutral-400 hover:text-neutral-300 p-2"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-700">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-900/20'
                  : 'text-neutral-400 hover:text-neutral-300'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 max-h-96 overflow-y-auto">
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Titre *</label>
                  <input
                    type="text"
                    value={caseForm.title}
                    onChange={(e) => updateForm('title', e.target.value)}
                    className="input-mdt w-full"
                    placeholder="Titre de l'enquête"
                  />
                </div>
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Priorité</label>
                  <select
                    value={caseForm.priority}
                    onChange={(e) => updateForm('priority', e.target.value)}
                    className="input-mdt w-full"
                  >
                    <option value="low">Faible</option>
                    <option value="medium">Moyenne</option>
                    <option value="high">Élevée</option>
                    <option value="urgent">Urgente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Description</label>
                <textarea
                  value={caseForm.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                  rows={4}
                  className="input-mdt w-full"
                  placeholder="Description détaillée de l'enquête..."
                />
              </div>

              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Tags</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    className="input-mdt flex-1"
                    placeholder="Ajouter un tag..."
                  />
                  <button
                    onClick={addTag}
                    className="bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {caseForm.tags.map((tag: string, index: number) => (
                    <span key={index} className="bg-neutral-700 text-neutral-300 px-3 py-1 rounded flex items-center gap-2">
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="text-red-400 hover:text-red-300"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                  className="input-mdt flex-1"
                  placeholder="Ajouter une note..."
                />
                <button
                  onClick={handleAddNote}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded self-end"
                >
                  Ajouter
                </button>
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto">
                {case_?.notes.map((note) => (
                  <div key={note.id} className="bg-neutral-700 border border-neutral-600 rounded p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-400 text-sm">{note.author}</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          note.type === 'evidence' ? 'bg-purple-900/30 text-purple-400' :
                          note.type === 'update' ? 'bg-blue-900/30 text-blue-400' :
                          'bg-neutral-600 text-neutral-300'
                        }`}>
                          {note.type}
                        </span>
                      </div>
                      <span className="text-neutral-500 text-xs">
                        {new Date(note.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-neutral-300">{note.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'evidence' && (
            <div className="text-center py-8 text-neutral-500">
              <div className="text-4xl mb-4">🗂️</div>
              <p>Système de preuves à implémenter</p>
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-6">
              {/* Linked Citizens */}
              <div>
                <h3 className="text-lg font-medium text-white mb-4">Personnes liées</h3>
                <div className="space-y-2">
                  {caseForm.linkedEntities.map((entity: LinkedEntity, index: number) => (
                    <div key={index} className="bg-neutral-700 border border-neutral-600 rounded p-3 flex justify-between items-center">
                      <div>
                        <span className="text-white font-medium">{entity.name}</span>
                        <span className="text-neutral-400 text-sm ml-2">({entity.role})</span>
                      </div>
                      <button
                        onClick={() => removeLinkedEntity(index)}
                        className="text-red-400 hover:text-red-300"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <select
                    className="input-mdt w-full"
                    onChange={(e) => {
                      if (e.target.value) {
                        const citizen = availableCitizens.find(c => c.id === e.target.value);
                        if (citizen) {
                          addLinkedEntity('citizen', citizen.id, 'suspect');
                        }
                        e.target.value = '';
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">Ajouter une personne...</option>
                    {availableCitizens
                      .filter(c => !caseForm.linkedEntities.find((le: LinkedEntity) => le.id === c.id))
                      .map((citizen) => (
                        <option key={citizen.id} value={citizen.id}>
                          {citizen.firstName} {citizen.lastName}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Linked Reports */}
              <div>
                <h3 className="text-lg font-medium text-white mb-4">Rapports liés</h3>
                <div className="space-y-2">
                  {caseForm.linkedReports.map((reportId: string) => {
                    const report = availableReports.find(r => r.id === reportId);
                    return report ? (
                      <div key={reportId} className="bg-neutral-700 border border-neutral-600 rounded p-3 flex justify-between items-center">
                        <div>
                          <span className="text-white font-medium">{report.title}</span>
                          <span className="text-neutral-400 text-sm ml-2">({report.type})</span>
                        </div>
                        <button
                          onClick={() => removeLinkedReport(reportId)}
                          className="text-red-400 hover:text-red-300"
                        >
                          ✕
                        </button>
                      </div>
                    ) : null;
                  })}
                  <select
                    className="input-mdt w-full"
                    onChange={(e) => {
                      if (e.target.value) {
                        addLinkedReport(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">Lier un rapport...</option>
                    {availableReports
                      .filter(r => !caseForm.linkedReports.includes(r.id))
                      .map((report) => (
                        <option key={report.id} value={report.id}>
                          {report.title} ({report.type})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Investigations;