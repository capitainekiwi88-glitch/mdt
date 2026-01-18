import React, { useState, useEffect, useRef } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { Unit, UnitMember, Department } from "../../types";

interface UnitManagementProps {
  department: Department;
  userId: string;
}

// Click-to-Pick System
interface PickState {
  isPicked: boolean;
  pickedOfficer: UnitMember | null;
  ghostElement: HTMLElement | null;
}

const useClickToPick = () => {
  const [pickState, setPickState] = useState<PickState>({
    isPicked: false,
    pickedOfficer: null,
    ghostElement: null
  });

  const pickOfficer = (officer: UnitMember, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    console.log('Picking officer:', officer.fullName);

    // If we already have an officer picked, put it back
    if (pickState.isPicked && pickState.ghostElement) {
      console.log('Putting officer back');
      handleOfficerDrop(pickState.pickedOfficer!, null);
      dropInZone(null);
      return;
    }

    // Create ghost element that follows cursor
    const ghost = (event.currentTarget as HTMLElement).cloneNode(true) as HTMLElement;
    ghost.style.position = 'fixed';
    ghost.style.pointerEvents = 'none';
    ghost.style.zIndex = '9999';
    ghost.style.transform = 'rotate(5deg) scale(1.05)';
    ghost.classList.add('shadow-2xl');
    ghost.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.8)';
    ghost.style.opacity = '0.8';

    // Position it at cursor initially
    const updatePosition = (e: MouseEvent) => {
      ghost.style.left = `${e.clientX - 20}px`;
      ghost.style.top = `${e.clientY - 20}px`;
    };

    updatePosition(event.nativeEvent);
    document.body.appendChild(ghost);

    // Follow cursor
    const handleMouseMove = (e: MouseEvent) => {
      updatePosition(e);
    };

    document.addEventListener('mousemove', handleMouseMove);

    // Remove the move listener when clicking anywhere
    const handleGlobalClick = (e: MouseEvent) => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleGlobalClick);

      // Check if clicked on a drop zone
      const zones = document.querySelectorAll('[data-drop-zone]');
      let clickedOnZone = false;

      zones.forEach((zone) => {
        const rect = zone.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right &&
            e.clientY >= rect.top && e.clientY <= rect.bottom) {
          clickedOnZone = true;
          const zoneId = zone.getAttribute('data-drop-zone');
          console.log('Clicked on zone:', zoneId);

          // Highlight briefly
          zone.classList.add('border-green-500', 'bg-green-500/20');
          setTimeout(() => {
            zone.classList.remove('border-green-500', 'bg-green-500/20');
          }, 300);
        }
      });

      // If not clicked on a zone, return to available
      if (!clickedOnZone) {
        console.log('Clicked outside zones, returning officer');
        handleOfficerDrop(officer, null);
      }

      // Clean up ghost
      if (ghost.parentNode) {
        ghost.style.transition = 'all 0.3s ease';
        ghost.style.opacity = '0';
        setTimeout(() => {
          document.body.removeChild(ghost);
        }, 300);
      }

      setPickState({
        isPicked: false,
        pickedOfficer: null,
        ghostElement: null
      });
    };

    document.addEventListener('click', handleGlobalClick);

    setPickState({
      isPicked: true,
      pickedOfficer: officer,
      ghostElement: ghost
    });

    console.log('Officer picked and following cursor');
  };

  const dropInZone = (zoneId: string | null) => {
    console.log('Dropping officer in zone:', zoneId);

    if (pickState.ghostElement) {
      // Visual feedback
      const ghost = pickState.ghostElement;
      ghost.style.transition = 'all 0.3s ease';
      ghost.style.opacity = '0';
      ghost.style.transform = 'scale(0.8)';

      setTimeout(() => {
        if (ghost.parentNode) {
          document.body.removeChild(ghost);
        }
      }, 300);
    }

    const pickedOfficer = pickState.pickedOfficer;

    setPickState({
      isPicked: false,
      pickedOfficer: null,
      ghostElement: null
    });

    return pickedOfficer;
  };

  return { pickState, pickOfficer, dropInZone };
};

// Officer Card Component (Click to Pick)
const OfficerCard: React.FC<{
  officer: UnitMember;
  onRemove?: () => void;
  onPick: (officer: UnitMember, event: React.MouseEvent) => void;
  isPicked: boolean;
}> = ({ officer, onRemove, onPick, isPicked }) => {
  const handleRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove?.();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'busy': return 'bg-yellow-500';
      case 'en-route': return 'bg-blue-500';
      case 'off-duty': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div
      className={`bg-neutral-700 border border-neutral-600 rounded p-3 cursor-pointer hover:border-neutral-500 transition-all duration-200 group select-none ${
        isPicked ? 'ring-2 ring-blue-500 bg-blue-500/10' : 'hover:scale-105'
      }`}
      onClick={(e) => onPick(officer, e)}
      title={isPicked ? "Cliquez pour reposer" : "Cliquez pour prendre"}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="text-white font-medium">{officer.fullName}</div>
          <div className="text-neutral-400 text-sm">
            {officer.badgeNumber} • {officer.rank}
          </div>
          <div className="text-neutral-500 text-xs">{officer.location}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${getStatusColor(officer.status)}`}></div>
          {onRemove && (
            <button
              onClick={handleRemoveClick}
              className="text-red-400 hover:text-red-300 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Retirer de l'unité"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const UnitManagement: React.FC<UnitManagementProps> = ({ department, userId }) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [availableOfficers, setAvailableOfficers] = useState<UnitMember[]>([]);
  const [showCreateUnit, setShowCreateUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState("");
  const [loading, setLoading] = useState(true);
  const { pickState, pickOfficer, dropInZone } = useClickToPick();

  useEffect(() => {
    loadUnits();
    loadAvailableOfficers();
  }, [department]);

  const loadUnits = async () => {
    try {
      const data = await fetchNui<Unit[]>("getUnits", { department });
      setUnits(data || []);
    } catch (error) {
      console.error("Error loading units:", error);
    }
  };

  const loadAvailableOfficers = async () => {
    try {
      const data = await fetchNui<UnitMember[]>("getAvailableOfficers", { department });
      setAvailableOfficers(data || []);
    } catch (error) {
      console.error("Error loading officers:", error);
      // Mock data for testing
      setAvailableOfficers([
        {
          userId: "officer1",
          fullName: "John Smith",
          badgeNumber: "1234",
          rank: "Officer",
          status: "available",
          location: "Downtown",
          lastActivity: new Date().toISOString()
        },
        {
          userId: "officer2",
          fullName: "Jane Doe",
          badgeNumber: "5678",
          rank: "Sergeant",
          status: "busy",
          location: "Harbor",
          lastActivity: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const createUnit = async () => {
    if (!newUnitName.trim()) return;

    try {
      await fetchNui("createUnit", {
        unit: {
          name: newUnitName,
          department,
          members: [],
          status: "active"
        }
      });
      setNewUnitName("");
      setShowCreateUnit(false);
      loadUnits();
    } catch (error) {
      console.error("Error creating unit:", error);
    }
  };

  const deleteUnit = async (unitId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette unité ?")) return;

    try {
      await fetchNui("deleteUnit", { unitId });
      loadUnits();
    } catch (error) {
      console.error("Error deleting unit:", error);
    }
  };

  const handleOfficerDrop = async (officer: UnitMember, targetUnitId: string | null) => {
    try {
      if (targetUnitId) {
        // Add officer to unit
        console.log("Adding officer to unit:", officer.userId, targetUnitId);
        await fetchNui("addOfficerToUnit", { officerId: officer.userId, unitId: targetUnitId });
      } else {
        // Remove officer from unit
        console.log("Removing officer from unit:", officer.userId);
        await fetchNui("removeOfficerFromUnit", { officerId: officer.userId });
      }
      loadUnits();
      loadAvailableOfficers();
    } catch (error) {
      console.error("Error updating officer assignment:", error);
    }
  };

  const handleZoneClick = (zoneId: string | null) => {
    // This is now handled by the global click listener in pickOfficer
    // We just need to trigger the drop when clicking on zones
    if (pickState.isPicked && pickState.pickedOfficer) {
      console.log('Zone clicked, dropping officer in:', zoneId);
      handleOfficerDrop(pickState.pickedOfficer, zoneId);
      dropInZone(zoneId);
    }
  };

  const handlePickOfficer = (officer: UnitMember, event: React.MouseEvent) => {
    pickOfficer(officer, event);
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-neutral-400">Chargement des unités...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Gestion des Unités</h2>
          <p className="text-neutral-400 text-sm">Organisez vos équipes et suivez leur activité</p>
        </div>
        <button
          onClick={() => setShowCreateUnit(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded flex items-center gap-2 transition"
        >
          <span>+</span>
          Nouvelle Unité
        </button>
      </div>

      {/* Create Unit Modal */}
      {showCreateUnit && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
          <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-96" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-4">Créer une unité</h3>
            <input
              type="text"
              value={newUnitName}
              onChange={(e) => setNewUnitName(e.target.value)}
              placeholder="Nom de l'unité"
              className="input-mdt w-full mb-4"
              onKeyPress={(e) => e.key === 'Enter' && createUnit()}
            />
            <div className="flex gap-3">
              <button
                onClick={createUnit}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded flex-1"
              >
                Créer
              </button>
              <button
                onClick={() => setShowCreateUnit(false)}
                className="bg-neutral-700 hover:bg-neutral-600 text-white px-4 py-2 rounded flex-1"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Available Officers */}
        <div
          data-drop-zone="available"
          className={`bg-neutral-800 border-2 border-dashed rounded-lg p-4 min-h-[400px] transition-colors duration-200 cursor-pointer ${
            pickState.isPicked ? 'border-blue-500 bg-blue-500/10 hover:bg-blue-500/20' : 'border-neutral-600'
          }`}
          onClick={() => handleZoneClick(null)}
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
            Officiers Disponibles
            <span className="text-xs text-neutral-400">
              {pickState.isPicked ? "(Cliquez pour reposer)" : "(Cliquez sur un agent puis ici)"}
            </span>
          </h3>
          <div className="space-y-2">
            {availableOfficers.map((officer) => (
              <OfficerCard
                key={officer.userId}
                officer={officer}
                onPick={handlePickOfficer}
                isPicked={pickState.isPicked && pickState.pickedOfficer?.userId === officer.userId}
              />
            ))}
            {availableOfficers.length === 0 && (
              <div className="text-neutral-500 text-center py-8">
                Aucun officier disponible
              </div>
            )}
          </div>
        </div>

        {/* Units */}
        <div className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {units.map((unit) => (
              <div
                key={unit.id}
                data-drop-zone={unit.id}
                className={`bg-neutral-800 border rounded-lg p-4 min-h-[300px] transition-colors duration-200 cursor-pointer ${
                  pickState.isPicked ? 'border-blue-500 bg-blue-500/10 hover:bg-blue-500/20' : 'border-neutral-700'
                }`}
                onClick={() => handleZoneClick(unit.id)}
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-white font-semibold flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    {unit.name}
                  </h4>
                  <button
                    onClick={() => deleteUnit(unit.id)}
                    className="text-red-400 hover:text-red-300 p-1"
                    title="Supprimer l'unité"
                  >
                    🗑️
                  </button>
                </div>

                <div className="space-y-2 group">
                    {unit.members && unit.members.map((member) => (
                      <OfficerCard
                        key={member.userId}
                        officer={member}
                        onRemove={() => handleOfficerDrop(member, null)}
                        onPick={handlePickOfficer}
                        isPicked={pickState.isPicked && pickState.pickedOfficer?.userId === member.userId}
                      />
                    ))}
                  {(!unit.members || unit.members.length === 0) && (
                    <div className="text-neutral-500 text-center py-8 border-2 border-dashed border-neutral-600 rounded">
                      Glissez un officier ici
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {units.length === 0 && (
            <div className="text-center py-12 text-neutral-500">
              <div className="text-4xl mb-4">👥</div>
              <p>Aucune unité créée</p>
              <p className="text-sm">Cliquez sur "Nouvelle Unité" pour commencer</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnitManagement;