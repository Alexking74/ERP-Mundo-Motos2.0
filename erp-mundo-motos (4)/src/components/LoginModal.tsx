import React, { useState } from 'react';
import { Usuario } from '../types';
import { SEDES_DISPONIBLES, SedeConfig } from '../config/sedes';
import { Lock, User, KeyRound, Building2, ShieldAlert, LogIn, Bike } from 'lucide-react';

interface LoginModalProps {
  onLogin: (usuario: string, contrasena: string, sede: string) => Promise<{ success: boolean; user?: Usuario; error?: string }>;
  activeSede: SedeConfig;
  onSelectSede: (sedeId: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  onLogin,
  activeSede,
  onSelectSede
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Por favor ingrese usuario y contraseña');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await onLogin(username.trim(), password.trim(), activeSede.id);
      if (!res.success) {
        setErrorMessage(res.error || 'Credenciales de acceso incorrectas');
      }
    } catch (err: any) {
      setErrorMessage('Error al verificar credenciales: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        
        {/* Header Header Banner */}
        <div className="bg-gradient-to-r from-red-800 via-red-600 to-red-700 p-6 text-center text-white relative">
          <div className="inline-flex p-3 bg-white/10 rounded-2xl mb-3 backdrop-blur shadow-inner">
            <Bike className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">ERP MUNDO MOTOS</h2>
          <p className="text-xs text-red-100 mt-1 font-medium">
            Sistema Integrado de Gestión Concesionario Honda
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Sede Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-red-400" />
              Sede de Operación
            </label>
            <select
              value={activeSede.id}
              onChange={(e) => onSelectSede(e.target.value)}
              className="w-full bg-slate-950 text-slate-100 text-xs rounded-xl px-3 py-2.5 border border-slate-800 focus:outline-none focus:border-red-500 font-medium"
            >
              {SEDES_DISPONIBLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} — {s.descripcion}
                </option>
              ))}
            </select>
          </div>

          {/* Usuario */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              Usuario
            </label>
            <input
              type="text"
              placeholder="Ingrese su usuario registando en Google Sheets"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full bg-slate-950 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-800 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Contraseña */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              Contraseña
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-slate-950 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-800 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-3 bg-red-950/80 border border-red-800 rounded-xl text-red-300 text-xs flex items-center gap-2 animate-shake">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-red-950/50 transition active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <span className="inline-block animate-spin font-normal">⌛ Verificando con Google Sheets...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>INGRESAR AL SISTEMA</span>
              </>
            )}
          </button>

        </form>

        {/* Security Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800/80 text-center text-[10px] text-slate-500 flex items-center justify-center gap-1">
          <Lock className="w-3 h-3 text-slate-600" />
          <span>Validación en tiempo real con la hoja USUARIOS del backend</span>
        </div>

      </div>
    </div>
  );
};
