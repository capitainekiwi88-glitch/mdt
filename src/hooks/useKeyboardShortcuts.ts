import { useEffect } from "react";

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  callback: () => void;
  description?: string;
}

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[], enabled: boolean = true) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignorer si on est dans un input, textarea, ou contenteditable
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.contentEditable === "true"
      ) {
        return;
      }

      shortcuts.forEach((shortcut) => {
        const keyMatch = shortcut.key.toLowerCase() === e.key.toLowerCase();
        const ctrlMatch = shortcut.ctrl ? e.ctrlKey || e.metaKey : !(e.ctrlKey || e.metaKey);
        const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
        const altMatch = shortcut.alt ? e.altKey : !e.altKey;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          e.preventDefault();
          shortcut.callback();
        }
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcuts, enabled]);
};

// Raccourcis par défaut pour le MDT
export const defaultMDTShortcuts: KeyboardShortcut[] = [
  {
    key: "k",
    ctrl: true,
    description: "Ouvrir la recherche",
    callback: () => {
      // Sera implémenté avec le composant de recherche
      console.log("Recherche rapide");
    },
  },
  {
    key: "n",
    ctrl: true,
    description: "Nouveau rapport",
    callback: () => {
      // Sera implémenté avec le contexte
      console.log("Nouveau rapport");
    },
  },
  {
    key: "s",
    ctrl: true,
    description: "Sauvegarder",
    callback: () => {
      // Sera implémenté avec le contexte
      console.log("Sauvegarder");
    },
  },
  {
    key: "/",
    description: "Aide",
    callback: () => {
      // Sera implémenté avec le composant d'aide
      console.log("Aide");
    },
  },
];
