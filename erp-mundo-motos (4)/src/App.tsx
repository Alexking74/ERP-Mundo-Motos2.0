import React, { useState, useEffect } from 'react';
import { DatabaseState, ModuleKey, PrintDocumentData, Usuario } from './types';
import { SEDES_DISPONIBLES, SedeConfig } from './config/sedes';
import {
  fetchFullDatabase,
  checkBackendStatus,
  apiLogin,
  apiLogout,
  apiAppendRow,
  apiUpdateRow,
  apiDeleteRow,
  apiSaveLocalDb
} from './services/api';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { LoginModal } from './components/LoginModal';
import { DashboardView } from './components/DashboardView';
import { POSView } from './components/POSView';
import { ModuleView } from './components/ModuleView';
import { AuditView } from './components/AuditView';
import { Client360View } from './components/Client360View';
import { DriveDocumentsModal } from './components/DriveDocumentsModal';
import { PrintModal } from './components/PrintModal';

export const App: React.FC = () => {
  // Application state
  const [currentUser, setCurrentUser] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('mm_erp_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeSede, setActiveSede] = useState<SedeConfig>(SEDES_DISPONIBLES[0]);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [printDocument, setPrintDocument] = useState<PrintDocumentData | null>(null);

  // Database State
  const [db, setDb] = useState<DatabaseState>({
    usuarios: [],
    motos_en_sala: [],
    preventas: [],
    actas: [],
    recibos: [],
    revisiones: [],
    cortes_de_ventas: [],
    salidas_externas: [],
    llegada_de_repuestos: [],
    salida_de_repuestos: [],
    repuestos_solicitados: [],
    referencias_estudios: [],
    eventos: [],
    matriculas: [],
    comisiones: [],
    letras: [],
    devoluciones: [],
    perfil_clientes: [],
    movimientos_financieros: [],
    gastos: [],
    documentos_drive: []
  });

  // Initial load & Polling
  const loadDatabase = async () => {
    setIsSyncing(true);
    try {
      const data = await fetchFullDatabase(activeSede.id);
      setDb(data);
      setIsConnected(true);
    } catch (err) {
      console.error("Error loading database:", err);
      setIsConnected(false);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadDatabase();
    const interval = setInterval(async () => {
      const status = await checkBackendStatus();
      setIsConnected(status.connected);
    }, 20000);
    return () => clearInterval(interval);
  }, [activeSede.id]);

  // Auth Handlers
  const handleLogin = async (usr: string, pass: string, sedeId: string) => {
    const res = await apiLogin(usr, pass, sedeId);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      localStorage.setItem('mm_erp_user', JSON.stringify(res.user));
    }
    return res;
  };

  const handleLogout = async () => {
    if (currentUser) {
      await apiLogout(
        currentUser.usuario,
        activeSede.id,
        currentUser.nombre_completo,
        currentUser.rol
      );
    }
    setCurrentUser(null);
    localStorage.removeItem('mm_erp_user');
  };

  // Helper for audit logging
  const logAuditEvent = async (
    modulo: string,
    accion: string,
    prioridad: 'VERDE' | 'AMARILLA' | 'ROJA',
    campo: string,
    vAnt: string,
    vNue: string,
    motivo: string
  ) => {
    const now = new Date();
    const newEvent = [
      Date.now(),
      now.toISOString().split('T')[0],
      now.toTimeString().split(' ')[0],
      currentUser?.usuario || 'SISTEMA',
      currentUser?.rol || 'Administrador',
      modulo,
      accion,
      prioridad,
      campo,
      vAnt,
      vNue,
      motivo,
      'PROCESADO'
    ];
    await apiAppendRow('EVENTOS', newEvent, activeSede.id);
  };

  // CRUD API Wrappers
  const handleAppendRow = async (sheetName: string, rowData: any[]) => {
    const res = await apiAppendRow(sheetName, rowData, activeSede.id);
    if (res.success) {
      await logAuditEvent(
        sheetName,
        'CREAR',
        'VERDE',
        'REGISTRO COMPLETO',
        '',
        JSON.stringify(rowData.slice(0, 3)),
        'Creación de registro desde ERP Web App'
      );
      await loadDatabase();
    }
    return res;
  };

  const handleUpdateRow = async (
    sheetName: string,
    searchColIndex: number,
    searchValue: string,
    updateData: any[]
  ) => {
    const res = await apiUpdateRow(sheetName, searchColIndex, searchValue, updateData, activeSede.id);
    if (res.success) {
      await logAuditEvent(
        sheetName,
        'ACTUALIZAR',
        'AMARILLA',
        `COL_${searchColIndex}`,
        searchValue,
        JSON.stringify(updateData.slice(0, 3)),
        'Edición de registro desde ERP Web App'
      );
      await loadDatabase();
    }
    return res;
  };

  const handleDeleteRow = async (
    sheetName: string,
    searchColIndex: number,
    searchValue: string
  ) => {
    const res = await apiDeleteRow(sheetName, searchColIndex, searchValue, activeSede.id);
    if (res.success) {
      await logAuditEvent(
        sheetName,
        'ELIMINAR',
        'ROJA',
        `COL_${searchColIndex}`,
        searchValue,
        '',
        'Eliminación de registro con validación anti-duplicados'
      );
      await loadDatabase();
    }
    return res;
  };

  const handleAddDriveDocument = async (doc: any) => {
    const newDocs = [...(db.documentos_drive || []), doc];
    const updatedDb = { ...db, documentos_drive: newDocs };
    setDb(updatedDb);
    await apiSaveLocalDb(updatedDb, activeSede.id);
  };

  // Record Counts for Sidebar
  const recordsCount: Record<string, number> = {
    'PREVENTAS': db.preventas.length,
    'DATOS ACTAS': db.actas.length,
    'RECIBOS': db.recibos.length,
    'DEVOLUCIONES': db.devoluciones.length,
    'PERFIL CLIENTES': db.perfil_clientes.length,
    'MATRICULAS PARA TRANSITO': db.matriculas.length,
    'CORTES DE VENTAS': db.cortes_de_ventas.length,
    'COMISIONES': db.comisiones.length,
    'LETRAS': db.letras.length,
    'SALIDA DE REPUESTOS': db.salida_de_repuestos.length,
    'LLEGADA INVENTARIO': db.llegada_de_repuestos.length,
    'MOTOS EN SALA': db.motos_en_sala.length,
    'GASTOS': db.gastos.length,
    'REFERENCIAS ESTUDIOS': db.referencias_estudios.length,
    'PEDIDOS Y PRODUCTOS SOLICITADOS': db.repuestos_solicitados.length,
    'REVISIONES': db.revisiones.length,
    'USUARIOS': db.usuarios.length,
    'MOVIMIENTOS FINANCIEROS': db.movimientos_financieros.length,
    'EVENTOS': db.eventos.length
  };

  // Render Login Modal if no session
  if (!currentUser) {
    return (
      <LoginModal
        onLogin={handleLogin}
        activeSede={activeSede}
        onSelectSede={(id) => {
          const s = SEDES_DISPONIBLES.find(x => x.id === id);
          if (s) setActiveSede(s);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Top Header */}
      <Header
        currentUser={currentUser}
        activeSede={activeSede}
        onSelectSede={(id) => {
          const s = SEDES_DISPONIBLES.find(x => x.id === id);
          if (s) setActiveSede(s);
        }}
        isConnected={isConnected}
        isSyncing={isSyncing}
        onRefresh={loadDatabase}
        onLogout={handleLogout}
      />

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar Navigation */}
        <Sidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          currentUser={currentUser}
          recordsCount={recordsCount}
        />

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-slate-950/60">
          
          {/* Dashboard */}
          {activeModule === 'dashboard' && (
            <DashboardView
              db={db}
              activeSede={activeSede}
              onNavigate={setActiveModule}
              currentUser={currentUser}
            />
          )}

          {/* POS - Punto de Venta */}
          {activeModule === 'pos' && (
            <POSView
              db={db}
              activeSede={activeSede}
              currentUser={currentUser}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onPrintDocument={setPrintDocument}
              onNavigate={setActiveModule}
            />
          )}

          {/* PREVENTAS */}
          {activeModule === 'preventas' && (
            <ModuleView
              moduleKey="preventas"
              title="Preventas & Encargos de Motos"
              sheetName="PREVENTAS"
              data={db.preventas}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onPrintDocument={setPrintDocument}
              columnSchema={[
                { key: 'fecha_de_inicio', label: 'Fecha Inicio', type: 'date' },
                { key: 'id_del_encargo', label: 'ID Encargo', primaryKey: true },
                { key: 'modelo', label: 'Modelo' },
                { key: 'color', label: 'Color' },
                { key: 'tipo_de_moto', label: 'Tipo Moto' },
                { key: 'precio_moto', label: 'Precio Moto', type: 'number' },
                { key: 'forma_de_pago', label: 'Forma Pago' },
                { key: 'total_abono', label: 'Total Abono', type: 'number' },
                { key: 'cedula', label: 'Cédula Cliente' },
                { key: 'nombre', label: 'Nombre' },
                { key: 'apellido', label: 'Apellido' },
                { key: 'telefono', label: 'Teléfono' },
                { key: 'correo', label: 'Correo' },
                { key: 'direccion', label: 'Dirección' },
                { key: 'deuda', label: 'Deuda Saldo', type: 'number' },
                { key: 'estado', label: 'Estado', type: 'select', options: ['ACTIVA', 'PENDIENTE', 'EN ESPERA', 'FINALIZADA', 'DEVUELTA'] }
              ]}
            />
          )}

          {/* DATOS ACTAS */}
          {activeModule === 'actas' && (
            <ModuleView
              moduleKey="actas"
              title="Datos Actas de Entrega de Vehículos"
              sheetName="DATOS ACTAS"
              data={db.actas}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onPrintDocument={setPrintDocument}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'acta', label: 'No. Acta', primaryKey: true },
                { key: 'tipo_documento', label: 'Tipo Doc' },
                { key: 'documento', label: 'Cédula / NIT' },
                { key: 'nombres', label: 'Nombres' },
                { key: 'apellidos', label: 'Apellidos' },
                { key: 'telefono', label: 'Teléfono' },
                { key: 'direccion', label: 'Dirección' },
                { key: 'moto', label: 'Motocicleta' },
                { key: 'color', label: 'Color' },
                { key: 'modelo', label: 'Modelo' },
                { key: 'motor', label: 'No. Motor' },
                { key: 'chasis', label: 'No. Chasis' },
                { key: 'valor_moto', label: 'Valor Moto', type: 'number' },
                { key: 'total_recibido', label: 'Total Recibido', type: 'number' },
                { key: 'rango', label: 'Placa / Rango' },
                { key: 'estado', label: 'Estado' },
                { key: 'deuda_actual', label: 'Deuda Actual', type: 'number' }
              ]}
            />
          )}

          {/* RECIBOS */}
          {activeModule === 'recibos' && (
            <ModuleView
              moduleKey="recibos"
              title="Recibos de Caja (Ingresos & Egresos)"
              sheetName="RECIBOS"
              data={db.recibos}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onPrintDocument={setPrintDocument}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'numero_recibo', label: 'No. Recibo', primaryKey: true },
                { key: 'recibo_de_pertenencia', label: 'Nombre / Pertenencia' },
                { key: 'concepto', label: 'Concepto del Pago' },
                { key: 'entrada', label: 'Valor Entrada', type: 'number' },
                { key: 'salida', label: 'Valor Salida', type: 'number' },
                { key: 'estados_adicionales', label: 'Notas / Estado' }
              ]}
            />
          )}

          {/* MOTOS EN SALA */}
          {activeModule === 'motos_en_sala' && (
            <ModuleView
              moduleKey="motos_en_sala"
              title="Inventario de Motos en Sala (Showroom)"
              sheetName="MOTOS EN SALA"
              data={db.motos_en_sala}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha_envio', label: 'Fecha Envío', type: 'date' },
                { key: 'numero_chasis', label: 'Número Chasis', primaryKey: true },
                { key: 'numero_motor', label: 'Número Motor' },
                { key: 'motocicleta', label: 'Motocicleta' },
                { key: 'color', label: 'Color' },
                { key: 'precio', label: 'Precio', type: 'number' },
                { key: 'modelo', label: 'Modelo' },
                { key: 'cilindraje', label: 'Cilindraje' },
                { key: 'vendida', label: 'Vendida', type: 'select', options: ['NO', 'SI'] },
                { key: 'sitio_de_donde_viene', label: 'Procedencia' },
                { key: 'confirmacion_de_llegada', label: 'Confirmación' }
              ]}
            />
          )}

          {/* MATRICULAS */}
          {activeModule === 'matriculas' && (
            <ModuleView
              moduleKey="matriculas"
              title="Matrículas & Trámites de Tránsito"
              sheetName="MATRICULAS PARA TRANSITO"
              data={db.matriculas}
              currentUser={currentUser}
              activeSede={activeSede}
              db={db}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'rango', label: 'Rango / Placa', primaryKey: true },
                { key: 'nombre', label: 'Nombres' },
                { key: 'apellidos', label: 'Apellidos' },
                { key: 'documento', label: 'Cédula' },
                { key: 'motocicleta', label: 'Motocicleta' },
                { key: 'motor', label: 'No. Motor' },
                { key: 'chasis', label: 'No. Chasis' },
                { key: 'transito', label: 'Secretaría Tránsito' },
                { key: 'valor', label: 'Valor Trámite', type: 'number' },
                { key: 'estado', label: 'Estado' }
              ]}
            />
          )}

          {/* REVISIONES */}
          {activeModule === 'revisiones' && (
            <ModuleView
              moduleKey="revisiones"
              title="Servicio Técnico & Revisiones de Taller"
              sheetName="REVISIONES"
              data={db.revisiones}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onPrintDocument={setPrintDocument}
              columnSchema={[
                { key: 'km', label: 'Kilometraje' },
                { key: 'razon', label: 'Razón / Tipo Mantenimiento' },
                { key: 'estado', label: 'Estado' },
                { key: 'fecha_servicio', label: 'Fecha Servicio', type: 'date' },
                { key: 'nombre', label: 'Nombre Cliente' },
                { key: 'cedula', label: 'Cédula' },
                { key: 'moto', label: 'Motocicleta' },
                { key: 'chasis', label: 'Chasis', primaryKey: true },
                { key: 'placa', label: 'Placa' }
              ]}
            />
          )}

          {/* GASTOS */}
          {activeModule === 'gastos' && (
            <ModuleView
              moduleKey="gastos"
              title="Gastos & Egresos Administrativos"
              sheetName="GASTOS"
              data={db.gastos}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'recibo', label: 'No. Comprobante', primaryKey: true },
                { key: 'razon', label: 'Razón del Gasto' },
                { key: 'valor', label: 'Monto Gasto', type: 'number' },
                { key: 'otros', label: 'Observaciones' }
              ]}
            />
          )}

          {/* CORTES DE VENTAS */}
          {activeModule === 'cortes_de_ventas' && (
            <ModuleView
              moduleKey="cortes_de_ventas"
              title="Cortes de Ventas (Cierre Diario de Caja)"
              sheetName="CORTES DE VENTAS"
              data={db.cortes_de_ventas}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onPrintDocument={setPrintDocument}
              columnSchema={[
                { key: 'ticket', label: 'Ticket ID', primaryKey: true },
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'base_del_dia', label: 'Base del Día', type: 'number' },
                { key: 'entrada_efectivo_motos', label: 'Efectivo Motos', type: 'number' },
                { key: 'entrada_transferencia_motos', label: 'Bancos Motos', type: 'number' },
                { key: 'salidas_totales', label: 'Salidas Totales', type: 'number' },
                { key: 'valor_total', label: 'Valor Total Arqueo', type: 'number' }
              ]}
            />
          )}

          {/* SALIDA DE REPUESTOS */}
          {activeModule === 'salida_de_repuestos' && (
            <ModuleView
              moduleKey="salida_de_repuestos"
              title="Salida de Repuestos & Ventas Mostrador"
              sheetName="SALIDA DE REPUESTOS"
              data={db.salida_de_repuestos}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'referencia', label: 'Referencia / Código', primaryKey: true },
                { key: 'producto', label: 'Producto Repuesto' },
                { key: 'cantidad', label: 'Cantidad', type: 'number' },
                { key: 'precio', label: 'Precio Unitario', type: 'number' },
                { key: 'valor_total', label: 'Valor Total', type: 'number' }
              ]}
            />
          )}

          {/* LLEGADA INVENTARIO */}
          {activeModule === 'llegada_de_repuestos' && (
            <ModuleView
              moduleKey="llegada_de_repuestos"
              title="Llegada de Repuestos (Entradas Inventario)"
              sheetName="LLEGADA INVENTARIO"
              data={db.llegada_de_repuestos}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'referencia', label: 'Referencia Código', primaryKey: true },
                { key: 'producto', label: 'Producto' },
                { key: 'cantidad', label: 'Cantidad', type: 'number' },
                { key: 'precio_venta', label: 'Precio Venta', type: 'number' },
                { key: 'valor_total', label: 'Valor Total', type: 'number' }
              ]}
            />
          )}

          {/* PEDIDOS Y PRODUCTOS SOLICITADOS */}
          {activeModule === 'repuestos_solicitados' && (
            <ModuleView
              moduleKey="repuestos_solicitados"
              title="Pedidos & Repuestos Solicitados"
              sheetName="PEDIDOS Y PRODUCTOS SOLICITADOS"
              data={db.repuestos_solicitados}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'referencia', label: 'Referencia', primaryKey: true },
                { key: 'producto', label: 'Producto Repuesto' },
                { key: 'documento', label: 'Cédula Cliente' },
                { key: 'nombre', label: 'Nombre Cliente' },
                { key: 'telefono', label: 'Teléfono' },
                { key: 'valor', label: 'Valor Total', type: 'number' },
                { key: 'estado', label: 'Estado', type: 'select', options: ['PENDIENTE', 'SOLICITADO', 'EN CAMINO', 'DISPONIBLE', 'ENTREGADO', 'CANCELADO'] }
              ]}
            />
          )}

          {/* DEVOLUCIONES */}
          {activeModule === 'devoluciones' && (
            <ModuleView
              moduleKey="devoluciones"
              title="Devoluciones & Cancelaciones"
              sheetName="DEVOLUCIONES"
              data={db.devoluciones}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha_devolucion', label: 'Fecha Devolución', type: 'date' },
                { key: 'numero_documento', label: 'Cédula / Documento', primaryKey: true },
                { key: 'nombres', label: 'Nombres' },
                { key: 'motivo', label: 'Motivo Devolución' },
                { key: 'monto', label: 'Monto Devolución', type: 'number' },
                { key: 'metodo_devolucion', label: 'Método Pago' },
                { key: 'estado', label: 'Estado' }
              ]}
            />
          )}

          {/* COMISIONES */}
          {activeModule === 'comisiones' && (
            <ModuleView
              moduleKey="comisiones"
              title="Comisiones, IVA & Ganancias"
              sheetName="COMISIONES"
              data={db.comisiones}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'moto', label: 'Motocicleta / Modelo', primaryKey: true },
                { key: 'valor', label: 'Valor Moto', type: 'number' },
                { key: 'porc_iva', label: '% IVA' },
                { key: 'valor_iva', label: 'Valor IVA', type: 'number' },
                { key: 'valor_sin_iva', label: 'Valor sin IVA', type: 'number' },
                { key: 'porc_ganancia', label: '% Ganancia' },
                { key: 'valor_ganancia', label: 'Ganancia Neta', type: 'number' }
              ]}
            />
          )}

          {/* LETRAS */}
          {activeModule === 'letras' && (
            <ModuleView
              moduleKey="letras"
              title="Letras de Cambio & Cartera"
              sheetName="LETRAS"
              data={db.letras}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'casillero', label: 'Casillero', primaryKey: true },
                { key: 'numero_letras', label: 'No. Letras' },
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'num_letra_pagar', label: 'Cuota No.' },
                { key: 'valor_letra', label: 'Valor Cuota', type: 'number' },
                { key: 'total_recibido', label: 'Total Recibido', type: 'number' },
                { key: 'estado', label: 'Estado' }
              ]}
            />
          )}

          {/* REFERENCIAS ESTUDIOS */}
          {activeModule === 'referencias_estudios' && (
            <ModuleView
              moduleKey="referencias_estudios"
              title="Estudios de Crédito & Referencias"
              sheetName="REFERENCIAS ESTUDIOS"
              data={db.referencias_estudios}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'no', label: 'No.', type: 'number' },
                { key: 'documento', label: 'Cédula Cliente', primaryKey: true },
                { key: 'nombres_completos_cliente', label: 'Nombre Cliente' },
                { key: 'nombre_referencia_1', label: 'Referencia 1' },
                { key: 'telefono_1', label: 'Teléfono 1' },
                { key: 'nombre_referencia_2', label: 'Referencia 2' },
                { key: 'telefono_2', label: 'Teléfono 2' },
                { key: 'plataforma', label: 'Plataforma Crédito' },
                { key: 'acta', label: 'Acta Relacionada' }
              ]}
            />
          )}

          {/* MOVIMIENTOS FINANCIEROS */}
          {activeModule === 'movimientos_financieros' && (
            <ModuleView
              moduleKey="movimientos_financieros"
              title="Histórico de Movimientos Financieros"
              sheetName="MOVIMIENTOS FINANCIEROS"
              data={db.movimientos_financieros}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'id_movimiento', label: 'ID Movimiento', primaryKey: true },
                { key: 'fecha', label: 'Fecha', type: 'date' },
                { key: 'tipo_movimiento', label: 'Tipo' },
                { key: 'modulo_origen', label: 'Módulo Origen' },
                { key: 'documento_cliente', label: 'Cédula Cliente' },
                { key: 'nombre_cliente', label: 'Nombre' },
                { key: 'concepto', label: 'Concepto' },
                { key: 'valor_entrada', label: 'Entrada', type: 'number' },
                { key: 'valor_salida', label: 'Salida', type: 'number' },
                { key: 'metodo_pago', label: 'Método Pago' }
              ]}
            />
          )}

          {/* USUARIOS (Admin Only) */}
          {activeModule === 'usuarios' && (
            <ModuleView
              moduleKey="usuarios"
              title="Gestión de Usuarios & Personal"
              sheetName="USUARIOS"
              data={db.usuarios}
              currentUser={currentUser}
              activeSede={activeSede}
              onAppendRow={handleAppendRow}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              columnSchema={[
                { key: 'id_usuario', label: 'ID Usuario', primaryKey: true, type: 'number' },
                { key: 'nombre_completo', label: 'Nombre Completo' },
                { key: 'documento', label: 'Cédula' },
                { key: 'usuario', label: 'Usuario Access' },
                { key: 'contrasena', label: 'Contraseña' },
                { key: 'rol', label: 'Rol', type: 'select', options: ['Administrador', 'Vendedor', 'Asesor', 'Sala'] },
                { key: 'estado', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo', 'Suspendido'] },
                { key: 'sede', label: 'Sede' },
                { key: 'celular', label: 'Celular' },
                { key: 'correo', label: 'Correo' }
              ]}
            />
          )}

          {/* EVENTOS (Auditoría) */}
          {activeModule === 'eventos' && (
            <AuditView eventos={db.eventos} />
          )}

          {/* PERFIL CLIENTES 360 */}
          {activeModule === 'perfil_clientes' && (
            <Client360View db={db} />
          )}

          {/* DOCUMENTOS DRIVE */}
          {activeModule === 'documentos_drive' && (
            <DriveDocumentsModal
              documentos={db.documentos_drive || []}
              onAddDocument={handleAddDriveDocument}
              currentUser={currentUser}
            />
          )}

        </main>
      </div>

      {/* Print Modal overlay */}
      {printDocument && (
        <PrintModal
          documentData={printDocument}
          onClose={() => setPrintDocument(null)}
          currentUser={currentUser}
        />
      )}

    </div>
  );
};

export default App;
