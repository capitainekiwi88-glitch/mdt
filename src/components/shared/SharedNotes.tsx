import React, { useState, useEffect } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { SharedNote, Department } from "../../types";

interface SharedNotesProps {
  department: Department;
  userId: string;
  userName: string;
}

const SharedNotes: React.FC<SharedNotesProps> = ({ department, userId, userName }) => {
  const [notes, setNotes] = useState<SharedNote[]>([]);
  const [showCreateNote, setShowCreateNote] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    content: "",
    sharedWith: [] as Department[]
  });

  const departments: { id: Department; name: string; color: string }[] = [
    { id: "lspd", name: "LSPD", color: "blue" },
    { id: "fib", name: "FIB", color: "purple" },
    { id: "lsfd", name: "LSFD", color: "red" },
    { id: "lsdph", name: "LSDPH", color: "green" },
    { id: "gov", name: "Gouvernement", color: "yellow" }
  ];

  useEffect(() => {
    loadNotes();
  }, [department]);

  const loadNotes = async () => {
    try {
      const data = await fetchNui<SharedNote[]>("getSharedNotes", { department });
      setNotes(data || []);
    } catch (error) {
      console.error("Error loading shared notes:", error);
      // Mock data for demo
      setNotes([
        {
          id: "note-1",
          title: "Opération spéciale ce soir",
          content: "Raid prévu à 22h au port. Toutes les unités disponibles requises. FIB en support.",
          author: "Chief Johnson",
          authorId: "admin",
          department: "lspd",
          sharedWith: ["fib", "lsfd"],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]);
    }
  };

  const createNote = async () => {
    if (!newNote.title.trim() || !newNote.content.trim()) return;

    try {
      await fetchNui("createSharedNote", {
        note: {
          title: newNote.title,
          content: newNote.content,
          author: userName,
          authorId: userId,
          department,
          sharedWith: newNote.sharedWith
        }
      });

      setNewNote({ title: "", content: "", sharedWith: [] });
      setShowCreateNote(false);
      loadNotes();
    } catch (error) {
      console.error("Error creating note:", error);
    }
  };

  const deleteNote = async (noteId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette note ?")) return;

    try {
      await fetchNui("deleteSharedNote", { noteId });
      loadNotes();
    } catch (error) {
      console.error("Error deleting note:", error);
    }
  };

  const toggleDepartment = (dept: Department) => {
    setNewNote(prev => ({
      ...prev,
      sharedWith: prev.sharedWith.includes(dept)
        ? prev.sharedWith.filter(d => d !== dept)
        : [...prev.sharedWith, dept]
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Notes Partagées</h2>
          <p className="text-neutral-400 text-sm">Informations partagées entre services</p>
        </div>
        <button
          onClick={() => setShowCreateNote(true)}
          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded flex items-center gap-2 transition"
        >
          <span>+</span>
          Nouvelle Note
        </button>
      </div>

      {/* Create Note Modal */}
      {showCreateNote && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
          <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-6 w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-4">Créer une note partagée</h3>

            <div className="space-y-4">
              <input
                type="text"
                value={newNote.title}
                onChange={(e) => setNewNote(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Titre de la note"
                className="input-mdt w-full"
              />

              <textarea
                value={newNote.content}
                onChange={(e) => setNewNote(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Contenu de la note..."
                rows={4}
                className="input-mdt w-full"
              />

              <div>
                <label className="text-neutral-300 text-sm font-medium mb-2 block">
                  Partager avec :
                </label>
                <div className="flex flex-wrap gap-2">
                  {departments.map((dept) => (
                    <button
                      key={dept.id}
                      onClick={() => toggleDepartment(dept.id)}
                      className={`px-3 py-1 rounded text-sm transition ${
                        newNote.sharedWith.includes(dept.id)
                          ? `bg-${dept.color}-600 text-white`
                          : `bg-neutral-700 text-neutral-300 hover:bg-neutral-600`
                      }`}
                    >
                      {dept.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={createNote}
                  className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded flex-1"
                >
                  Publier
                </button>
                <button
                  onClick={() => setShowCreateNote(false)}
                  className="bg-neutral-700 hover:bg-neutral-600 text-white px-4 py-2 rounded flex-1"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notes List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {notes.map((note) => (
          <div
            key={note.id}
            className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-neutral-600 transition"
          >
            <div className="flex justify-between items-start mb-3">
              <h4 className="text-white font-semibold text-lg">{note.title}</h4>
              {note.authorId === userId && (
                <button
                  onClick={() => deleteNote(note.id)}
                  className="text-red-400 hover:text-red-300 p-1"
                  title="Supprimer"
                >
                  🗑️
                </button>
              )}
            </div>

            <p className="text-neutral-300 text-sm mb-3 line-clamp-3">
              {note.content}
            </p>

            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>Par {note.author}</span>
              <span>{new Date(note.createdAt).toLocaleDateString()}</span>
            </div>

            {note.sharedWith.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {note.sharedWith.map((dept) => {
                  const deptInfo = departments.find(d => d.id === dept);
                  return (
                    <span
                      key={dept}
                      className={`px-2 py-1 rounded text-xs bg-${deptInfo?.color || 'neutral'}-900/50 text-${deptInfo?.color || 'neutral'}-300`}
                    >
                      {deptInfo?.name || dept}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {notes.length === 0 && (
        <div className="text-center py-12 text-neutral-500">
          <div className="text-4xl mb-4">📝</div>
          <p>Aucune note partagée</p>
          <p className="text-sm">Créez la première note pour partager des informations</p>
        </div>
      )}
    </div>
  );
};

export default SharedNotes;