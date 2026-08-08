import React, { useState } from 'react';
import { DatabaseState, PerfilCliente } from '../types';
import { User, Search, ShoppingCart, FileCheck, Bike, Wrench, Receipt, Users, Phone, Mail, MapPin, ExternalLink } from 'lucide-react';

interface Client360ViewProps {
  db: DatabaseState;
}

export const Client360View: React.FC<Client360ViewProps> = ({ db }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);

  // Consolidated client list from PERFIL CLIENTES + Preventas + Actas
  const clientMap = new Map<string, { doc: string; name: string; phone: string; email: string; address: string }>();

  db.perfil_clientes.forEach(c => {
    if (c.numero_documento) {
      clientMap.set(c.numero_documento.trim(), {
        doc: c.numero_documento.trim(),
        name: `${c.nombres || ''} ${c.apellidos || ''}`.trim() || 'Cliente Sin Nombre',
        phone: c.telefono_principal || '',
        email: c.correo || '',
        address: c.direccion || ''
      });
    }
  });

  db.preventas.forEach(p => {
    if (p.cedula && !clientMap.has(p.cedula.trim())) {
      clientMap.set(p.cedula.trim(), {
        doc: p.cedula.trim(),
        name: `${p.nombre || ''} ${p.apellido || ''}`.trim() || 'Cliente',
        phone: p.telefono || '',
        email: p.correo || '',
        address: p.direccion || ''
      });
    }
  });

  db.actas.forEach(a => {
    if (a.documento && !clientMap.has(a.documento.trim())) {
      clientMap.set(a.documento.trim(), {
        doc: a.documento.trim(),
        name: `${a.nombres || ''} ${a.apellidos || ''}`.trim() || 'Cliente',
        phone: a.telefono || '',
        email: a.correo || '',
        address: a.direccion || ''
      });
    }
  });

  const allClients = Array.from(clientMap.values());

  const filteredClients = allClients.filter(c =>
    c.doc.includes(searchTerm) || c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeClient = selectedDoc ? clientMap.get(selectedDoc) : allClients[0];

  // Related records for active client
  const clientPreventas = activeClient ? db.preventas.filter(p => (p.cedula || '').trim() === activeClient.doc) : [];
  const clientActas = activeClient ? db.actas.filter(a => (a.documento || '').trim() === activeClient.doc) : [];
  const clientMatriculas = activeClient ? db.matriculas.filter(m => (m.documento || '').trim() === activeClient.doc) : [];
  const clientRevisiones = activeClient ? db.revisiones.filter(r => (r.cedula || '').trim() === activeClient.doc) : [];
  const clientReferencias = activeClient ? db.referencias_estudios.filter(r => (r.documento || '').trim() === activeClient.doc) : [];

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-red-500" />
            Visor Unificado 360° Perfil de Clientes
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Búsqueda consolidada en tiempo real de Preventas, Actas, Matrículas, Revisiones y Créditos por número de documento.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Buscar cédula o nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2.5 border border-slate-800 focus:outline-none focus:border-red-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Client Selector Column */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            Clientes Registrados ({filteredClients.length})
          </h3>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filteredClients.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">Sin registros de clientes</div>
            ) : (
              filteredClients.map((c) => {
                const isSelected = activeClient?.doc === c.doc;
                return (
                  <button
                    key={c.doc}
                    onClick={() => setSelectedDoc(c.doc)}
                    className={`w-full p-3 rounded-xl border text-left transition ${
                      isSelected
                        ? 'bg-red-950/60 border-red-800 text-slate-100 shadow-lg'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs">{c.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex justify-between">
                      <span>C.C. {c.doc}</span>
                      <span>{c.phone}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Client Detail Column (2 Spans) */}
        <div className="lg:col-span-2 space-y-6">
          {!activeClient ? (
            <div className="p-12 bg-slate-900 border border-slate-800 rounded-2xl text-center text-slate-500 text-xs">
              Seleccione un cliente para ver su historial completo 360°
            </div>
          ) : (
            <>
              {/* Profile Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center font-bold text-lg shadow-lg">
                      {activeClient.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-100">{activeClient.name}</h3>
                      <div className="text-xs text-slate-400 font-medium">Documento C.C. #{activeClient.doc}</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-300">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-400" />
                    <div><span className="text-[10px] text-slate-500 block">Celular</span><strong>{activeClient.phone || 'N/A'}</strong></div>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-400" />
                    <div><span className="text-[10px] text-slate-500 block">Correo</span><strong>{activeClient.email || 'N/A'}</strong></div>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-amber-400" />
                    <div><span className="text-[10px] text-slate-500 block">Dirección</span><strong>{activeClient.address || 'N/A'}</strong></div>
                  </div>
                </div>
              </div>

              {/* Preventas Section */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-amber-400" />
                  Preventas & Encargos ({clientPreventas.length})
                </h4>
                {clientPreventas.length === 0 ? (
                  <div className="text-xs text-slate-500 p-3 bg-slate-950 rounded-xl">Sin registros de preventas</div>
                ) : (
                  <div className="space-y-2">
                    {clientPreventas.map((p, idx) => (
                      <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs flex justify-between">
                        <div>
                          <div className="font-bold text-slate-200">ID: {p.id_del_encargo} — {p.modelo} ({p.color})</div>
                          <div className="text-slate-400">Abono: ${Number(p.total_abono || 0).toLocaleString()} COP — Deuda: ${Number(p.deuda || 0).toLocaleString()} COP</div>
                        </div>
                        <span className="font-bold text-amber-400">{p.estado}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actas Section */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  Actas de Entrega de Motos ({clientActas.length})
                </h4>
                {clientActas.length === 0 ? (
                  <div className="text-xs text-slate-500 p-3 bg-slate-950 rounded-xl">Sin registros de actas</div>
                ) : (
                  <div className="space-y-2">
                    {clientActas.map((a, idx) => (
                      <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs flex justify-between">
                        <div>
                          <div className="font-bold text-slate-200">Acta No. #{a.acta} — {a.moto} ({a.color})</div>
                          <div className="text-slate-400">Chasis: {a.chasis} | Motor: {a.motor}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-emerald-400">${Number(a.valor_moto || 0).toLocaleString()} COP</div>
                          <span className="text-[10px] text-slate-400">{a.fecha}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Revisiones Section */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-cyan-400" />
                  Historial de Servicios & Revisiones en Taller ({clientRevisiones.length})
                </h4>
                {clientRevisiones.length === 0 ? (
                  <div className="text-xs text-slate-500 p-3 bg-slate-950 rounded-xl">Sin registros de revisiones técnicas</div>
                ) : (
                  <div className="space-y-2">
                    {clientRevisiones.map((r, idx) => (
                      <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs flex justify-between">
                        <div>
                          <div className="font-bold text-slate-200">{r.moto} — KM: {r.km}</div>
                          <div className="text-slate-400">{r.razon} | Servicio: {r.fecha_servicio}</div>
                        </div>
                        <span className="font-bold text-cyan-400">{r.estado}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </>
          )}
        </div>

      </div>

    </div>
  );
};
