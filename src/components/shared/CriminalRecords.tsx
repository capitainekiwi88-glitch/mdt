import React, { useState, useEffect } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { CriminalRecord, Citizen, Report, LicenseType } from "../../types";

interface CriminalRecordsProps {
  department: string;
}

const CriminalRecords: React.FC<CriminalRecordsProps> = ({ department }) => {
  const [records, setRecords] = useState<CriminalRecord[]>([]);
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<CriminalRecord | null>(null);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCriminalRecords();
    loadCitizens();
  }, [department]);

  const loadCriminalRecords = async () => {
    try {
      const data = await fetchNui<CriminalRecord[]>("getCriminalRecords", { department });
      setRecords(data || []);
    } catch (error) {
      console.error("Error loading criminal records:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadCitizens = async () => {
    try {
      const data = await fetchNui<Citizen[]>("getCitizens", {});
      setCitizens(data || []);
    } catch (error) {
      console.error("Error loading citizens:", error);
    }
  };

  const handleCreateRecord = (citizenId: string) => {
    const citizen = citizens.find(c => c.id === citizenId);
    if (citizen) {
      const newRecord: CriminalRecord = {
        citizenId,
        status: 'clean',
        notes: '',
        licenses: {
          driver: false,
          weapon: false,
          helicopter: false,
          airplane: false
        },
        linkedReports: [],
        linkedCases: [],
        wantedLevel: 0,
        lastUpdated: new Date().toISOString()
      };
      setSelectedRecord(newRecord);
      setShowRecordModal(true);
    }
  };

  const handleSaveRecord = async (record: CriminalRecord) => {
    try {
      if (selectedRecord && !records.find(r => r.citizenId === record.citizenId)) {
        // New record
        await fetchNui("createCriminalRecord", { record });
      } else {
        // Update existing
        await fetchNui("updateCriminalRecord", { record });
      }
      setShowRecordModal(false);
      loadCriminalRecords();
    } catch (error) {
      console.error("Error saving criminal record:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'clean': return 'bg-green-500';
      case 'wanted': return 'bg-red-500';
      case 'deceased': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'clean': return 'En règle';
      case 'wanted': return 'Recherché';
      case 'deceased': return 'Décédé';
      default: return status;
    }
  };

  if (loading) {
    return <div className="text-center py-8">Chargement des casiers...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Casiers Judiciaires</h2>
          <p className="text-neutral-400 text-sm">Gérez les casiers et licences des citoyens</p>
        </div>
      </div>

      {/* Records List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {records.map((record) => {
          const citizen = citizens.find(c => c.id === record.citizenId);
          return (
            <div
              key={record.citizenId}
              className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-neutral-500 transition cursor-pointer"
              onClick={() => {
                setSelectedRecord(record);
                setShowRecordModal(true);
              }}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  {record.photo ? (
                    <img src={record.photo} alt="Photo" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 bg-neutral-600 rounded-full flex items-center justify-center">
                      👤
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-medium">
                    {citizen ? `${citizen.firstName} ${citizen.lastName}` : 'Citoyen inconnu'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(record.status)}`}></div>
                    <span className="text-neutral-400 text-sm">{getStatusText(record.status)}</span>
                  </div>
                  <div className="text-neutral-500 text-xs mt-1">
                    {record.linkedReports.length} rapport(s)
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create new record for citizens without records */}
      <div className="border-t border-neutral-700 pt-6">
        <h3 className="text-lg font-medium text-white mb-4">Créer un nouveau casier</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {citizens
            .filter(citizen => !records.find(r => r.citizenId === citizen.id))
            .map((citizen) => (
              <div
                key={citizen.id}
                className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-blue-500 transition cursor-pointer"
                onClick={() => handleCreateRecord(citizen.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-neutral-600 rounded-full flex items-center justify-center">
                    👤
                  </div>
                  <div>
                    <div className="text-white font-medium">
                      {citizen.firstName} {citizen.lastName}
                    </div>
                    <div className="text-neutral-400 text-sm">
                      Aucun casier judiciaire
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Record Modal */}
      {showRecordModal && selectedRecord && (
        <CriminalRecordModal
          record={selectedRecord}
          citizen={citizens.find(c => c.id === selectedRecord.citizenId)!}
          onSave={handleSaveRecord}
          onClose={() => setShowRecordModal(false)}
        />
      )}
    </div>
  );
};

// Criminal Record Modal
interface CriminalRecordModalProps {
  record: CriminalRecord;
  citizen: Citizen;
  onSave: (record: CriminalRecord) => void;
  onClose: () => void;
}

const CriminalRecordModal: React.FC<CriminalRecordModalProps> = ({
  record,
  citizen,
  onSave,
  onClose
}) => {
  const [editedRecord, setEditedRecord] = useState<CriminalRecord>({ ...record });

  const updateRecord = (field: string, value: any) => {
    setEditedRecord(prev => ({ ...prev, [field]: value, lastUpdated: new Date().toISOString() }));
  };

  const updateLicense = (licenseType: keyof typeof editedRecord.licenses, value: boolean) => {
    setEditedRecord(prev => ({
      ...prev,
      licenses: { ...prev.licenses, [licenseType]: value },
      lastUpdated: new Date().toISOString()
    }));
  };

  const handleSave = () => {
    onSave(editedRecord);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
      <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex-shrink-0">
            {editedRecord.photo ? (
              <img src={editedRecord.photo} alt="Photo" className="w-20 h-20 rounded-full object-cover" />
            ) : (
              <div className="w-20 h-20 bg-neutral-600 rounded-full flex items-center justify-center text-2xl">
                👤
              </div>
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-white">
              {citizen.firstName} {citizen.lastName}
            </h2>
            <p className="text-neutral-400">ID: {citizen.id}</p>
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-3 h-3 rounded-full ${
                editedRecord.status === 'clean' ? 'bg-green-500' :
                editedRecord.status === 'wanted' ? 'bg-red-500' : 'bg-gray-500'
              }`}></div>
              <span className="text-neutral-300">
                {editedRecord.status === 'clean' ? 'En règle' :
                 editedRecord.status === 'wanted' ? 'Recherché' : 'Décédé'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Photo URL */}
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Photo (URL)</label>
            <input
              type="text"
              value={editedRecord.photo || ''}
              onChange={(e) => updateRecord('photo', e.target.value)}
              className="input-mdt w-full"
              placeholder="https://..."
            />
          </div>

          {/* Status */}
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Statut</label>
            <select
              value={editedRecord.status}
              onChange={(e) => updateRecord('status', e.target.value)}
              className="input-mdt w-full"
            >
              <option value="clean">En règle</option>
              <option value="wanted">Recherché</option>
              <option value="deceased">Décédé</option>
            </select>
          </div>

          {/* Wanted Level (if wanted) */}
          {editedRecord.status === 'wanted' && (
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Niveau de recherche</label>
              <select
                value={editedRecord.wantedLevel || 1}
                onChange={(e) => updateRecord('wantedLevel', parseInt(e.target.value))}
                className="input-mdt w-full"
              >
                <option value={1}>Niveau 1 - Mineur</option>
                <option value={2}>Niveau 2 - Modéré</option>
                <option value={3}>Niveau 3 - Grave</option>
                <option value={4}>Niveau 4 - Critique</option>
                <option value={5}>Niveau 5 - Maximum</option>
              </select>
            </div>
          )}

          {/* Licenses */}
          <div>
            <h3 className="text-lg font-medium text-white mb-4">Licences</h3>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={editedRecord.licenses.driver}
                  onChange={(e) => updateLicense('driver', e.target.checked)}
                  className="rounded"
                />
                <span className="text-neutral-300">Permis de conduire</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={editedRecord.licenses.weapon}
                  onChange={(e) => updateLicense('weapon', e.target.checked)}
                  className="rounded"
                />
                <span className="text-neutral-300">Port d'arme</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={editedRecord.licenses.helicopter}
                  onChange={(e) => updateLicense('helicopter', e.target.checked)}
                  className="rounded"
                />
                <span className="text-neutral-300">Hélicoptère</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={editedRecord.licenses.airplane}
                  onChange={(e) => updateLicense('airplane', e.target.checked)}
                  className="rounded"
                />
                <span className="text-neutral-300">Avion</span>
              </label>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Notes</label>
            <textarea
              value={editedRecord.notes}
              onChange={(e) => updateRecord('notes', e.target.value)}
              rows={4}
              className="input-mdt w-full"
              placeholder="Notes sur le citoyen..."
            />
          </div>

          {/* Linked Reports/Cases */}
          <div className="border-t border-neutral-700 pt-6">
            <h3 className="text-lg font-medium text-white mb-4">Historique</h3>
            <div className="space-y-2">
              <div className="text-neutral-400">
                {editedRecord.linkedReports.length} rapport(s) lié(s)
              </div>
              <div className="text-neutral-400">
                {editedRecord.linkedCases.length} dossier(s) lié(s)
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-6 border-t border-neutral-700">
            <button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded text-sm font-medium transition"
            >
              Enregistrer
            </button>
            <button
              onClick={onClose}
              className="bg-neutral-700 hover:bg-neutral-600 text-white px-6 py-2 rounded text-sm font-medium transition"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CriminalRecords;