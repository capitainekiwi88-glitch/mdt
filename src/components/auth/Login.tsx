import React, { useState } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { User } from "../../types";

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await fetchNui<User>("login", { username, password });
      
      if (user && user.id) {
        onLoginSuccess(user);
      } else {
        setError("Identifiants incorrects");
      }
    } catch (err) {
      setError("Erreur de connexion. Vérifiez vos identifiants.");
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/90 backdrop-blur-sm z-[70]">
      <div className="bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl p-8 w-full max-w-md mx-4">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-12 w-12 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-blue-900/40">
              MDT
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Mobile Data Terminal</h1>
              <p className="text-neutral-400 text-sm">Multi-Services</p>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="bg-red-900/20 border border-red-900/50 text-red-400 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="text-neutral-300 text-sm font-medium mb-2 block">
              Nom d'utilisateur
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-mdt w-full"
              placeholder="Entrez votre nom d'utilisateur"
              required
              disabled={loading}
              autoFocus
            />
          </div>

          <div>
            <label className="text-neutral-300 text-sm font-medium mb-2 block">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-mdt w-full"
              placeholder="Entrez votre mot de passe"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-700 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition shadow-lg shadow-blue-900/20"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-neutral-700">
          <p className="text-neutral-500 text-xs text-center">
            Système sécurisé • Accès réservé au personnel autorisé
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
