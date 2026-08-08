import React, { useState } from 'react';
import { EventoAuditoria } from '../types';
import { ShieldAlert, Search, Filter, ShieldCheck, Eye, Calendar, User, Tag } from 'lucide-react';

interface AuditViewProps {
  eventos: EventoAuditoria[];
}

export const AuditView: React.FC<AuditViewProps> = ({ eventos }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<EventoAuditoria | null>(null);

  const filteredEventos = eventos.filter((e) => {
    const matchesPriority = priorityFilter === 'ALL' || e.prioridad === priorityFilter;
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      (e.usuario || '').toLowerCase().includes(searchLower) ||
      (e.modulo || '').toLowerCase().includes(searchLower) ||
      (e.accion || '').toLowerCase().includes(searchLower) ||
      (e.campo || '').toLowerCase().includes(searchLower) ||
      (e.motivo || '').toLowerCase().includes(searchLower);
    return matchesPriority && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Caja Negra de Auditoría & Trazabilidad (EVENTOS)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Registro inalterable de auditoría. Monitoreo de creación, edición y eliminación de registros en Google Sheets.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-3">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-950 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 border border-slate-800 focus:outline-none focus:border-red-500"
          >
            <option value="ALL">Todas las Prioridades</option>
            <option value="VERDE">VERDE (Baja)</option>
            <option value="AMARILLA">AMARILLA (Media)</option>
            <option value="ROJA">ROJA (Crítica)</option>
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar en auditoría..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-950 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 border border-slate-800 focus:outline-none focus:border-red-500 w-48 sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Fecha & Hora</th>
                <th className="p-3">Usuario & Rol</th>
                <th className="p-3">Módulo</th>
                <th className="p-3">Acción</th>
                <th className="p-3">Prioridad</th>
                <th className="p-3">Campo Modificado</th>
                <th className="p-3 text-right">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredEventos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 font-medium">
                    Sin registros de eventos
                  </td>
                </tr>
              ) : (
                filteredEventos.slice().reverse().map((e, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-mono font-bold text-slate-400">#{e.id}</td>
                    <td className="p-3 font-medium whitespace-nowrap">
                      {e.fecha} <span className="text-slate-500 text-[10px]">{e.hora}</span>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-200">{e.usuario}</div>
                      <div className="text-[10px] text-slate-400 uppercase">{e.rol}</div>
                    </td>
                    <td className="p-3 font-semibold text-slate-300">{e.modulo}</td>
                    <td className="p-3 font-semibold text-slate-200">{e.accion}</td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        e.prioridad === 'ROJA'
                          ? 'bg-red-950 text-red-400 border-red-800'
                          : e.prioridad === 'AMARILLA'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      }`}>
                        {e.prioridad}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 truncate max-w-xs">{e.campo || e.motivo || 'N/A'}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setSelectedEvent(e)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition"
                        title="Ver inspección completa"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspection Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                Detalle del Evento #{selectedEvent.id}
              </h3>
              <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div><span className="text-slate-500 block">Usuario</span><strong>{selectedEvent.usuario} ({selectedEvent.rol})</strong></div>
                <div><span className="text-slate-500 block">Fecha & Hora</span><strong>{selectedEvent.fecha} {selectedEvent.hora}</strong></div>
                <div><span className="text-slate-500 block">Módulo</span><strong>{selectedEvent.modulo}</strong></div>
                <div><span className="text-slate-500 block">Acción</span><strong>{selectedEvent.accion}</strong></div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-500 block font-semibold">Valor Anterior:</span>
                <div className="text-red-400 font-mono bg-red-950/40 p-2 rounded border border-red-900/50">
                  {selectedEvent.valor_anterior || '(Vacío)'}
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-500 block font-semibold">Valor Nuevo:</span>
                <div className="text-emerald-400 font-mono bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                  {selectedEvent.valor_nuevo || '(Vacío)'}
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-500 block font-semibold">Motivo / Justificación:</span>
                <p className="text-slate-200 mt-0.5">{selectedEvent.motivo || 'Sin justificación registrada'}</p>
              </div>
            </div>

            <button
              onClick={() => setSelectedEvent(null)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
