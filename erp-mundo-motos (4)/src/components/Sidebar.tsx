import React, { useState } from 'react';
import { ModuleKey, Usuario } from '../types';
import {
  LayoutDashboard,
  ShoppingCart,
  FileCheck,
  CreditCard,
  RotateCcw,
  Bike,
  PackageCheck,
  PackageMinus,
  Clock,
  Wrench,
  Receipt,
  DollarSign,
  TrendingUp,
  Award,
  Users,
  ShieldAlert,
  Search,
  ChevronRight,
  FolderGit2,
  FileSpreadsheet,
  FileText
} from 'lucide-react';

interface SidebarProps {
  activeModule: ModuleKey;
  onSelectModule: (key: ModuleKey) => void;
  currentUser: Usuario | null;
  recordsCount?: Record<string, number>;
}

interface MenuItem {
  key: ModuleKey;
  label: string;
  icon: React.ReactNode;
  sheetName?: string;
  adminOnly?: boolean;
  description: string;
}

interface CategoryGroup {
  category: string;
  items: MenuItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  currentUser,
  recordsCount = {}
}) => {
  const [filterText, setFilterText] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isAdmin = currentUser?.rol === 'Administrador';

  const groups: CategoryGroup[] = [
    {
      category: 'General',
      items: [
        {
          key: 'dashboard',
          label: 'Dashboard Principal',
          icon: <LayoutDashboard className="w-4 h-4" />,
          description: 'Resumen ejecutivo de ventas, inventario y métricas en tiempo real'
        }
      ]
    },
    {
      category: 'Ventas & Operaciones',
      items: [
        {
          key: 'pos',
          label: 'POS - Punto de Venta',
          icon: <ShoppingCart className="w-4 h-4 text-emerald-400" />,
          description: 'Terminal de venta rápida de motocicletas, repuestos y accesorios'
        },
        {
          key: 'preventas',
          label: 'Preventas & Encargos',
          sheetName: 'PREVENTAS',
          icon: <ShoppingCart className="w-4 h-4" />,
          description: 'Encargos de motos, abonos y seguimiento de clientes'
        },
        {
          key: 'actas',
          label: 'Datos Actas (Ventas)',
          sheetName: 'DATOS ACTAS',
          icon: <FileCheck className="w-4 h-4" />,
          description: 'Actas de entrega de vehículos y liquidaciones completas'
        },
        {
          key: 'matriculas',
          label: 'Matrículas & Tránsito',
          sheetName: 'MATRICULAS PARA TRANSITO',
          icon: <FileSpreadsheet className="w-4 h-4" />,
          description: 'Trámites de placa, impuestos y secretarías de tránsito'
        },
        {
          key: 'recibos',
          label: 'Recibos de Caja',
          sheetName: 'RECIBOS',
          icon: <Receipt className="w-4 h-4" />,
          description: 'Libro diario de ingresos y abonos oficiales de caja'
        },
        {
          key: 'devoluciones',
          label: 'Devoluciones & Garantías',
          sheetName: 'DEVOLUCIONES',
          icon: <RotateCcw className="w-4 h-4" />,
          description: 'Registro de cancelaciones y devoluciones monetarias'
        }
      ]
    },
    {
      category: 'Inventario & Taller',
      items: [
        {
          key: 'motos_en_sala',
          label: 'Motos en Sala',
          sheetName: 'MOTOS EN SALA',
          icon: <Bike className="w-4 h-4" />,
          description: 'Inventario de motocicletas en vitrina por chasis y motor'
        },
        {
          key: 'llegada_de_repuestos',
          label: 'Llegada de Repuestos',
          sheetName: 'LLEGADA INVENTARIO',
          icon: <PackageCheck className="w-4 h-4" />,
          description: 'Entradas de mercancía y compras de repuestos'
        },
        {
          key: 'salida_de_repuestos',
          label: 'Salida de Repuestos',
          sheetName: 'SALIDA DE REPUESTOS',
          icon: <PackageMinus className="w-4 h-4" />,
          description: 'Ventas de mostrador y accesorios despachados'
        },
        {
          key: 'repuestos_solicitados',
          label: 'Pedidos & Encargos',
          sheetName: 'PEDIDOS Y PRODUCTOS SOLICITADOS',
          icon: <Clock className="w-4 h-4" />,
          description: 'Repuestos agotados o solicitados bajo pedido'
        },
        {
          key: 'revisiones',
          label: 'Revisiones & Taller',
          sheetName: 'REVISIONES',
          icon: <Wrench className="w-4 h-4" />,
          description: 'Mantenimientos preventivos, garantías y kilómetros'
        }
      ]
    },
    {
      category: 'Finanzas & Cartera',
      items: [
        {
          key: 'cortes_de_ventas',
          label: 'Cortes de Ventas (Caja)',
          sheetName: 'CORTES DE VENTAS',
          icon: <CreditCard className="w-4 h-4" />,
          description: 'Cierre de caja diario, arqueos y sobrantes/faltantes'
        },
        {
          key: 'gastos',
          label: 'Gastos & Salidas',
          sheetName: 'GASTOS',
          icon: <DollarSign className="w-4 h-4" />,
          description: 'Egresos administrativos, fletes y servicios'
        },
        {
          key: 'comisiones',
          label: 'Comisiones & IVA',
          sheetName: 'COMISIONES',
          icon: <Award className="w-4 h-4" />,
          description: 'Cálculo de ganancias por modelo de motocicleta e IVA'
        },
        {
          key: 'letras',
          label: 'Letras & Cartera',
          sheetName: 'LETRAS',
          icon: <FileText className="w-4 h-4" />,
          description: 'Cuotas de crédito propio y casilleros de pago'
        },
        {
          key: 'movimientos_financieros',
          label: 'Movimientos Financieros',
          sheetName: 'MOVIMIENTOS FINANCIEROS',
          icon: <TrendingUp className="w-4 h-4" />,
          description: 'Histórico unificado de transacciones y bancos'
        },
        {
          key: 'referencias_estudios',
          label: 'Referencias & Créditos',
          sheetName: 'REFERENCIAS ESTUDIOS',
          icon: <Users className="w-4 h-4" />,
          description: 'Estudios de crédito, referencias personales y codeudores'
        }
      ]
    },
    {
      category: 'Gestión & Auditoría',
      items: [
        {
          key: 'perfil_clientes',
          label: 'Visor 360° Clientes',
          sheetName: 'PERFIL CLIENTES',
          icon: <Users className="w-4 h-4" />,
          description: 'Consulta integral unificada de clientes por cédula'
        },
        {
          key: 'documentos_drive',
          label: 'Documentos Drive',
          icon: <FolderGit2 className="w-4 h-4" />,
          description: 'Gestor documental vinculado con carpetas de Google Drive'
        },
        {
          key: 'usuarios',
          label: 'Usuarios & Permisos',
          sheetName: 'USUARIOS',
          adminOnly: true,
          icon: <Users className="w-4 h-4 text-amber-400" />,
          description: 'Gestión de asesores, contraseñas y roles (Solo Admin)'
        },
        {
          key: 'eventos',
          label: 'Auditoría (EVENTOS)',
          sheetName: 'EVENTOS',
          adminOnly: true,
          icon: <ShieldAlert className="w-4 h-4 text-red-400" />,
          description: 'Caja negra de registro de eventos del sistema (Solo Admin)'
        }
      ]
    }
  ];

  return (
    <aside className={`bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-200 no-print ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Sidebar Top Filter */}
      <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
        {!isCollapsed && (
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar módulo..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 text-xs rounded-lg pl-8 pr-2.5 py-1.5 border border-slate-800 focus:outline-none focus:border-red-500"
            />
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 text-slate-400 hover:text-white bg-slate-800/80 rounded-lg hover:bg-slate-700 transition"
          title={isCollapsed ? "Expandir menú" : "Contraer menú"}
        >
          <ChevronRight className={`w-4 h-4 transition-transform ${isCollapsed ? '' : 'rotate-180'}`} />
        </button>
      </div>

      {/* Module Groups */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {groups.map((group, idx) => {
          const filteredItems = group.items.filter((item) => {
            if (item.adminOnly && !isAdmin) return false;
            if (!filterText) return true;
            return (
              item.label.toLowerCase().includes(filterText.toLowerCase()) ||
              item.description.toLowerCase().includes(filterText.toLowerCase())
            );
          });

          if (filteredItems.length === 0) return null;

          return (
            <div key={idx}>
              {!isCollapsed && (
                <div className="px-2 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {group.category}
                </div>
              )}
              <div className="space-y-0.5">
                {filteredItems.map((item) => {
                  const isActive = activeModule === item.key;
                  const count = item.sheetName ? recordsCount[item.sheetName] : undefined;

                  return (
                    <button
                      key={item.key}
                      onClick={() => onSelectModule(item.key)}
                      title={`${item.label} - ${item.description}`}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all group ${
                        isActive
                          ? 'bg-red-600/20 text-red-400 border border-red-500/30 shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                      }`}
                    >
                      <div className={`p-1 rounded-md transition ${
                        isActive ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                      }`}>
                        {item.icon}
                      </div>

                      {!isCollapsed && (
                        <div className="flex-1 text-left truncate">
                          <div className="font-semibold truncate">{item.label}</div>
                        </div>
                      )}

                      {!isCollapsed && count !== undefined && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-red-950 text-red-300 border border-red-800/80'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Status */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-800 bg-slate-950/40 text-[10px] text-slate-500 flex items-center justify-between">
          <span>Google Apps Script ERP v2.5</span>
          <span className="text-emerald-500 font-semibold">19 Hojas</span>
        </div>
      )}
    </aside>
  );
};
