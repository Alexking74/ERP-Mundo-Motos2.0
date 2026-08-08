import React from 'react';
import { SEDES_DISPONIBLES, SedeConfig } from '../config/sedes';
import { Usuario } from '../types';
import { RefreshCw, LogOut, ShieldCheck, UserCheck, Wifi, WifiOff, Building2 } from 'lucide-react';

interface HeaderProps {
  currentUser: Usuario | null;
  activeSede: SedeConfig;
  onSelectSede: (sedeId: string) => void;
  isConnected: boolean;
  isSyncing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  activeSede,
  onSelectSede,
  isConnected,
  isSyncing,
  onRefresh,
  onLogout
}) => {
  return (
    <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 sticky top-0 z-30 px-4 lg:px-6 py-3 transition-all no-print">
      <div className="flex flex-wrap items-center justify-between gap-4">
        
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-red-700 to-red-500 text-white p-2.5 rounded-xl shadow-lg shadow-red-950/50 flex items-center justify-center font-bold text-xl tracking-wider">
            MM
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-100 tracking-tight">ERP MUNDO MOTOS</h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-red-950/80 text-red-400 border border-red-800/80">
                HONDA
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span>Sincronizado con Google Sheets & Apps Script</span>
            </p>
          </div>
        </div>

        {/* Center: Sede Selector */}
        <div className="flex items-center gap-2 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
          <Building2 className="w-4 h-4 text-slate-400 ml-2" />
          <span className="text-xs font-medium text-slate-400 hidden sm:inline">Sede:</span>
          <select
            value={activeSede.id}
            onChange={(e) => onSelectSede(e.target.value)}
            className="bg-slate-900 text-slate-200 text-xs font-semibold rounded-lg px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:border-red-500 cursor-pointer"
          >
            {SEDES_DISPONIBLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} ({s.codigo})
              </option>
            ))}
          </select>
        </div>

        {/* Right Controls: Connection Status, User Info, Actions */}
        <div className="flex items-center gap-3 ml-auto sm:ml-0">
          
          {/* Connection Status Indicator */}
          <div
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all ${
              isConnected
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/80'
                : 'bg-red-950/60 text-red-400 border-red-800/80'
            }`}
            title={isConnected ? "Conexión activa con Google Apps Script Backend" : "Sin respuesta del backend"}
          >
            {isConnected ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Wifi className="w-3.5 h-3.5" />
                <span>CONECTADO</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 animate-pulse" />
                <span>SIN CONEXIÓN</span>
              </>
            )}
          </div>

          {/* Sync / Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isSyncing}
            className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 active:scale-95 transition rounded-lg border border-slate-700 flex items-center justify-center disabled:opacity-50"
            title="Sincronizar datos con Google Sheets"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-red-400' : ''}`} />
          </button>

          {/* Active User Badge */}
          {currentUser && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="hidden md:block text-right">
                <div className="text-xs font-semibold text-slate-200">{currentUser.nombre_completo}</div>
                <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                  {currentUser.rol === 'Administrador' ? (
                    <ShieldCheck className="w-3 h-3 text-red-400" />
                  ) : (
                    <UserCheck className="w-3 h-3 text-blue-400" />
                  )}
                  <span className="uppercase tracking-wider">{currentUser.rol}</span>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={onLogout}
                className="p-2 text-slate-400 hover:text-red-400 bg-slate-950 hover:bg-red-950/40 border border-slate-800 hover:border-red-900 rounded-lg transition active:scale-95 flex items-center gap-1.5"
                title="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-xs font-medium hidden lg:inline">Salir</span>
              </button>
            </div>
          )}

        </div>

      </div>
    </header>
  );
};
