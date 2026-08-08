import React from 'react';
import { DatabaseState, ModuleKey, Usuario } from '../types';
import { SedeConfig } from '../config/sedes';
import {
  FileCheck,
  ShoppingCart,
  Bike,
  Receipt,
  DollarSign,
  Clock,
  Wrench,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Building2,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';

interface DashboardViewProps {
  db: DatabaseState;
  activeSede: SedeConfig;
  onNavigate: (module: ModuleKey) => void;
  currentUser: Usuario | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  activeSede,
  onNavigate,
  currentUser
}) => {
  // Real calculations directly from DB
  const actasCount = db.actas.length;
  const preventasActivasCount = db.preventas.filter(p => p.estado === 'ACTIVA' || p.estado === 'PENDIENTE').length;
  const motosDisponiblesCount = db.motos_en_sala.filter(m => (m.vendida || '').toUpperCase() !== 'SI').length;
  const recibosCount = db.recibos.length;
  const repuestosSolicitadosCount = db.repuestos_solicitados.filter(r => (r.estado || '').toUpperCase() === 'PENDIENTE').length;
  const revisionesPendientesCount = db.revisiones.filter(r => (r.estado || '').toLowerCase().includes('pend')).length;
  const eventosCount = db.eventos.length;

  // Financial sums
  const totalMotosValor = db.actas.reduce((acc, a) => acc + (a.valor_moto || 0), 0);
  const totalRecibosEntrada = db.recibos.reduce((acc, r) => acc + (r.entrada || 0), 0);
  const totalGastosMonto = db.gastos.reduce((acc, g) => acc + (g.valor || 0), 0);

  const kpis = [
    {
      title: 'Motos Vendidas (Actas)',
      value: actasCount > 0 ? actasCount : 'Sin registros',
      subText: totalMotosValor > 0 ? `$${totalMotosValor.toLocaleString()} COP total` : 'Sin facturación',
      icon: <FileCheck className="w-5 h-5 text-emerald-400" />,
      bg: 'bg-emerald-950/40 border-emerald-800/80',
      module: 'actas' as ModuleKey
    },
    {
      title: 'Preventas Activas',
      value: preventasActivasCount > 0 ? preventasActivasCount : 'Sin registros',
      subText: `${db.preventas.length} total creadas`,
      icon: <ShoppingCart className="w-5 h-5 text-amber-400" />,
      bg: 'bg-amber-950/40 border-amber-800/80',
      module: 'preventas' as ModuleKey
    },
    {
      title: 'Motos en Sala Disponibles',
      value: motosDisponiblesCount > 0 ? motosDisponiblesCount : 'Sin registros',
      subText: `${db.motos_en_sala.length} en stock total`,
      icon: <Bike className="w-5 h-5 text-blue-400" />,
      bg: 'bg-blue-950/40 border-blue-800/80',
      module: 'motos_en_sala' as ModuleKey
    },
    {
      title: 'Recibos de Caja Emitidos',
      value: recibosCount > 0 ? recibosCount : 'Sin registros',
      subText: totalRecibosEntrada > 0 ? `$${totalRecibosEntrada.toLocaleString()} COP recaudado` : 'Sin movimientos',
      icon: <Receipt className="w-5 h-5 text-indigo-400" />,
      bg: 'bg-indigo-950/40 border-indigo-800/80',
      module: 'recibos' as ModuleKey
    },
    {
      title: 'Total Gastos Registrados',
      value: totalGastosMonto > 0 ? `$${totalGastosMonto.toLocaleString()} COP` : 'Sin registros',
      subText: `${db.gastos.length} comprobantes de egreso`,
      icon: <DollarSign className="w-5 h-5 text-red-400" />,
      bg: 'bg-red-950/40 border-red-800/80',
      module: 'gastos' as ModuleKey
    },
    {
      title: 'Pedidos & Backorders',
      value: repuestosSolicitadosCount > 0 ? repuestosSolicitadosCount : 'Sin registros',
      subText: 'Repuestos solicitados pendientes',
      icon: <Clock className="w-5 h-5 text-orange-400" />,
      bg: 'bg-orange-950/40 border-orange-800/80',
      module: 'repuestos_solicitados' as ModuleKey
    },
    {
      title: 'Revisiones en Taller',
      value: revisionesPendientesCount > 0 ? revisionesPendientesCount : 'Sin registros',
      subText: `${db.revisiones.length} registradas`,
      icon: <Wrench className="w-5 h-5 text-cyan-400" />,
      bg: 'bg-cyan-950/40 border-cyan-800/80',
      module: 'revisiones' as ModuleKey
    },
    {
      title: 'Eventos de Auditoría',
      value: eventosCount > 0 ? eventosCount : 'Sin registros',
      subText: 'Eventos registrados en auditoría',
      icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
      bg: 'bg-rose-950/40 border-rose-800/80',
      module: 'eventos' as ModuleKey
    }
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-red-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4 text-red-400" />
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                {activeSede.nombre} — {activeSede.codigo}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-slate-100">
              ¡Bienvenido, {currentUser?.nombre_completo || 'Usuario ERP'}!
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Panel de control operativo en tiempo real. Todos los módulos leen y escriben en Google Sheets respetando las 19 hojas y reglas de fila 3.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => onNavigate('pos')}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition active:scale-95"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>ABRIR TERMINAL POS</span>
            </button>
            <button
              onClick={() => onNavigate('preventas')}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5 transition active:scale-95"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-amber-400" />
              <span>Preventas</span>
            </button>
            <button
              onClick={() => onNavigate('actas')}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5 transition active:scale-95"
            >
              <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Actas</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <div
            key={idx}
            onClick={() => onNavigate(kpi.module)}
            className={`p-5 rounded-2xl border transition-all cursor-pointer hover:scale-[1.02] shadow-lg group ${kpi.bg}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-300">{kpi.title}</span>
              <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800 group-hover:border-slate-700 transition">
                {kpi.icon}
              </div>
            </div>
            <div className="text-2xl font-black text-slate-100 tracking-tight mb-1">
              {kpi.value}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{kpi.subText}</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-200" />
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Preventas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">Últimas Preventas Registradas</h3>
            </div>
            <button
              onClick={() => onNavigate('preventas')}
              className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {db.preventas.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 font-medium">Sin registros</div>
          ) : (
            <div className="space-y-2.5">
              {db.preventas.slice(0, 5).map((p, i) => (
                <div key={i} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-200">{p.nombre} {p.apellido}</div>
                    <div className="text-[11px] text-slate-400">{p.modelo} ({p.color}) — CC {p.cedula}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-400">${Number(p.total_abono || 0).toLocaleString()} COP</div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
                      {p.estado}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Audit Events */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-bold text-slate-100">Eventos Recientes de Auditoría</h3>
            </div>
            <button
              onClick={() => onNavigate('eventos')}
              className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
            >
              <span>Ver bitácora</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {db.eventos.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 font-medium">Sin registros</div>
          ) : (
            <div className="space-y-2.5">
              {db.eventos.slice(-5).reverse().map((e, i) => (
                <div key={i} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-200">{e.usuario} ({e.rol}) — {e.modulo}</div>
                    <div className="text-[11px] text-slate-400">{e.accion}: {e.motivo || e.campo}</div>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      e.prioridad === 'ROJA'
                        ? 'bg-red-950 text-red-400 border-red-800'
                        : e.prioridad === 'AMARILLA'
                        ? 'bg-amber-950 text-amber-300 border-amber-800'
                        : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    }`}>
                      {e.prioridad}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-1">{e.fecha} {e.hora}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
