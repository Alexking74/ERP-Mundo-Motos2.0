import React, { useState } from 'react';
import { DatabaseState, ModuleKey, PrintDocumentData, Usuario } from '../types';
import { SedeConfig } from '../config/sedes';
import { Search, Plus, Edit, Trash2, Printer, Eye, Download, ShieldAlert, CheckCircle2, X, RefreshCw, Sparkles } from 'lucide-react';

interface ModuleViewProps {
  moduleKey: ModuleKey;
  title: string;
  sheetName: string;
  data: any[];
  columnSchema: { key: string; label: string; type?: 'text' | 'number' | 'date' | 'select'; options?: string[]; primaryKey?: boolean; searchColIndex?: number }[];
  onAppendRow: (sheetName: string, rowData: any[]) => Promise<{ success: boolean; message?: string }>;
  onUpdateRow: (sheetName: string, searchColIndex: number, searchValue: string, updateData: any[]) => Promise<{ success: boolean; message?: string }>;
  onDeleteRow: (sheetName: string, searchColIndex: number, searchValue: string) => Promise<{ success: boolean; message: string }>;
  onPrintDocument?: (docData: PrintDocumentData) => void;
  currentUser: Usuario | null;
  activeSede: SedeConfig;
  db?: DatabaseState;
}

export const ModuleView: React.FC<ModuleViewProps> = ({
  moduleKey,
  title,
  sheetName,
  data,
  columnSchema,
  onAppendRow,
  onUpdateRow,
  onDeleteRow,
  onPrintDocument,
  currentUser,
  activeSede,
  db
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [viewingRow, setViewingRow] = useState<any | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search Column Index (default to first column or primaryKey)
  const pkCol = columnSchema.find(c => c.primaryKey) || columnSchema[0];
  const pkIndex = columnSchema.findIndex(c => c.key === pkCol.key);

  // Filter Data
  const filteredData = data.filter((row) => {
    if (!searchTerm) return true;
    const s = searchTerm.toLowerCase();
    return columnSchema.some((col) => {
      const val = row[col.key];
      return val && String(val).toLowerCase().includes(s);
    });
  });

  // Open Create Modal
  const handleOpenCreate = () => {
    const initial: Record<string, any> = {};
    columnSchema.forEach((col) => {
      if (col.key === 'fecha' || col.key === 'fecha_de_inicio' || col.key === 'fecha_creacion') {
        initial[col.key] = new Date().toISOString().split('T')[0];
      } else if (col.type === 'number') {
        initial[col.key] = 0;
      } else {
        initial[col.key] = '';
      }
    });
    setFormData(initial);
    setShowCreateModal(true);
    setAlertMessage(null);
  };

  // Open Edit Modal
  const handleOpenEdit = (row: any) => {
    setEditingRow(row);
    setFormData({ ...row });
    setAlertMessage(null);
  };

  // Auto-fill client and bike data for Matriculas de Transito
  const handleAutoFillMatriculas = (docVal: string) => {
    if (!docVal || !db) return;
    const cleanDoc = docVal.trim();
    if (!cleanDoc) return;

    // Search in perfil_clientes
    const client = (db.perfil_clientes || []).find(c => String(c.numero_documento).trim() === cleanDoc);
    // Search in actas
    const acta = (db.actas || []).find(a => String(a.documento).trim() === cleanDoc);

    const updated = { ...formData, documento: cleanDoc };

    if (client) {
      updated.nombre = client.nombres || updated.nombre;
      updated.apellidos = client.apellidos || updated.apellidos;
      updated.celular = client.telefono_principal || updated.celular;
      if (client.ciudad) updated.ciudad = client.ciudad;
    }

    if (acta) {
      if (!updated.nombre) updated.nombre = acta.nombres;
      if (!updated.apellidos) updated.apellidos = acta.apellidos;
      if (!updated.celular) updated.celular = acta.telefono;
      updated.motocicleta = acta.moto || updated.motocicleta;
      updated.motor = acta.motor || updated.motor;
      updated.chasis = acta.chasis || updated.chasis;
      updated.modelo = acta.modelo || updated.modelo;
      updated.cilindraje = acta.cilindraje || updated.cilindraje;
    }

    setFormData(updated);
    if (client || acta) {
      setAlertMessage({ type: 'success', text: `¡Datos autocompletados para Cédula ${cleanDoc} desde Perfil Cliente / Actas!` });
    } else {
      setAlertMessage({ type: 'error', text: `No se encontró un Perfil de Cliente previo para la cédula ${cleanDoc}. Se requiere ingreso manual.` });
    }
  };

  // Submit Form (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAlertMessage(null);

    const pkVal = formData[pkCol.key];

    // Duplication check before create
    if (!editingRow && pkVal) {
      const exists = data.some((r) => String(r[pkCol.key]).trim() === String(pkVal).trim());
      if (exists) {
        setAlertMessage({
          type: 'error',
          text: `El registro con ${pkCol.label} "${pkVal}" ya existe. No se permiten registros duplicados.`
        });
        setIsSubmitting(false);
        return;
      }
    }

    // Convert formData map into ordered array matching columnSchema
    const rowArray = columnSchema.map((col) => formData[col.key] ?? '');

    try {
      if (editingRow) {
        // UPDATE
        const searchVal = editingRow[pkCol.key];
        const res = await onUpdateRow(sheetName, pkIndex, searchVal, rowArray);
        if (res.success) {
          setAlertMessage({ type: 'success', text: 'Registro actualizado correctamente en Google Sheets.' });
          setEditingRow(null);
        } else {
          setAlertMessage({ type: 'error', text: res.message || 'Error al actualizar en Google Sheets.' });
        }
      } else {
        // CREATE
        const res = await onAppendRow(sheetName, rowArray);
        if (res.success) {
          setAlertMessage({ type: 'success', text: 'Registro creado correctamente en Google Sheets.' });
          setShowCreateModal(false);
        } else {
          setAlertMessage({ type: 'error', text: res.message || 'Error al agregar registro.' });
        }
      }
    } catch (err: any) {
      setAlertMessage({ type: 'error', text: 'Error inesperado: ' + err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Record
  const handleDelete = async (row: any) => {
    const pkVal = row[pkCol.key];
    if (!pkVal) return;

    // Safety check: count matches
    const matches = data.filter((r) => String(r[pkCol.key]).trim() === String(pkVal).trim());
    if (matches.length > 1) {
      alert(`ERROR DE SEGURIDAD: Se encontraron ${matches.length} registros duplicados para "${pkVal}". No se puede eliminar por ambigüedad. Proporcione una clave única.`);
      return;
    }

    if (!confirm(`¿Está seguro de que desea eliminar el registro "${pkVal}" en la hoja ${sheetName}? Esta acción es irreversible.`)) {
      return;
    }

    try {
      const res = await onDeleteRow(sheetName, pkIndex, pkVal);
      if (res.success) {
        setAlertMessage({ type: 'success', text: res.message });
      } else {
        setAlertMessage({ type: 'error', text: res.message });
      }
    } catch (err: any) {
      setAlertMessage({ type: 'error', text: 'Error al procesar eliminación: ' + err.message });
    }
  };

  // Handle Printable Document Trigger
  const handlePrint = (row: any) => {
    if (!onPrintDocument) return;

    let docType: PrintDocumentData['type'] = 'recibo';
    if (moduleKey === 'actas') docType = 'acta';
    if (moduleKey === 'preventas') docType = 'preventa';
    if (moduleKey === 'cortes_de_ventas') docType = 'corte';
    if (moduleKey === 'revisiones') docType = 'revision';

    onPrintDocument({
      type: docType,
      title: `${title} - Documento Oficial`,
      record: row
    });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Alert Notice */}
      {alertMessage && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between border shadow-lg ${
          alertMessage.type === 'success'
            ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
            : 'bg-red-950/80 border-red-800 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            {alertMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            <span>{alertMessage.text}</span>
          </div>
          <button onClick={() => setAlertMessage(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Header Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-100">{title}</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-semibold border border-slate-700">
              Hoja: {sheetName} ({filteredData.length})
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Consulta y administración directa sobre Google Sheets (Regla: Fila 1 y 2 protegidas).
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-950 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 border border-slate-800 focus:outline-none focus:border-red-500 w-44 sm:w-56"
            />
          </div>

          {/* Create Button */}
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-950/50 flex items-center gap-1.5 transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Registro</span>
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                {columnSchema.slice(0, 7).map((col) => (
                  <th key={col.key} className="p-3">{col.label}</th>
                ))}
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columnSchema.slice(0, 7).length + 1} className="p-12 text-center text-slate-500 font-medium">
                    Sin registros en la hoja {sheetName}
                  </td>
                </tr>
              ) : (
                filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition">
                    {columnSchema.slice(0, 7).map((col) => {
                      const val = row[col.key];
                      const isMoney = col.type === 'number' || (col.key.includes('valor') || col.key.includes('precio') || col.key.includes('monto') || col.key.includes('total') || col.key.includes('deuda'));
                      return (
                        <td key={col.key} className="p-3 font-medium whitespace-nowrap max-w-xs truncate">
                          {isMoney && typeof val === 'number' ? (
                            <span className="font-mono text-emerald-400">${val.toLocaleString()} COP</span>
                          ) : (
                            String(val ?? '')
                          )}
                        </td>
                      );
                    })}

                    {/* Actions Column */}
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Print Button if supported */}
                        {onPrintDocument && ['recibos', 'actas', 'preventas', 'cortes_de_ventas', 'revisiones'].includes(moduleKey) && (
                          <button
                            onClick={() => handlePrint(row)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition"
                            title="Imprimir documento oficial / PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* View Button */}
                        <button
                          onClick={() => setViewingRow(row)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition"
                          title="Ver detalle completo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit Button */}
                        <button
                          onClick={() => handleOpenEdit(row)}
                          className="p-1.5 bg-blue-950 hover:bg-blue-900 text-blue-300 rounded-lg border border-blue-800 transition"
                          title="Editar registro"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDelete(row)}
                          className="p-1.5 bg-red-950 hover:bg-red-900 text-red-400 rounded-lg border border-red-800 transition"
                          title="Eliminar de Google Sheets"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal Form */}
      {(showCreateModal || editingRow) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100">
                {editingRow ? `Editar Registro en ${sheetName}` : `Nuevo Registro en ${sheetName}`}
              </h3>
              <button
                onClick={() => { setShowCreateModal(false); setEditingRow(null); }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-2">
                {columnSchema.map((col) => (
                  <div key={col.key}>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {col.label} {col.primaryKey && <span className="text-red-400">* (Llave Principal)</span>}
                    </label>
                    {col.options ? (
                      <select
                        value={formData[col.key] || ''}
                        onChange={(e) => setFormData({ ...formData, [col.key]: e.target.value })}
                        className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl px-3 py-2 border border-slate-800 focus:outline-none focus:border-red-500"
                      >
                        <option value="">Seleccionar...</option>
                        {col.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="relative">
                        <input
                          type={col.type === 'number' ? 'number' : col.type === 'date' ? 'date' : 'text'}
                          value={formData[col.key] ?? ''}
                          onChange={(e) => setFormData({
                            ...formData,
                            [col.key]: col.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value
                          })}
                          required={col.primaryKey}
                          className={`w-full bg-slate-950 text-slate-200 text-xs rounded-xl ${
                            (col.key === 'documento' || col.key === 'cedula') ? 'pr-24 pl-3' : 'px-3'
                          } py-2 border border-slate-800 focus:outline-none focus:border-red-500`}
                        />
                        {(col.key === 'documento' || col.key === 'cedula') && (
                          <button
                            type="button"
                            onClick={() => handleAutoFillMatriculas(formData[col.key])}
                            className="absolute right-1 top-1 bottom-1 px-2.5 bg-red-950/80 hover:bg-red-900 text-red-300 text-[10px] font-bold rounded-lg border border-red-800/80 flex items-center gap-1 transition"
                            title="Buscar Perfil de Cliente y autocompletar información"
                          >
                            <Sparkles className="w-3 h-3 text-red-400" /> Auto
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setEditingRow(null); }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-950/50 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span>{editingRow ? 'Guardar Cambios' : 'Crear Registro'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {viewingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100">
                Inspección Detallada — {sheetName}
              </h3>
              <button onClick={() => setViewingRow(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-2 text-xs">
              {columnSchema.map((col) => (
                <div key={col.key} className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 font-medium block">{col.label}</span>
                  <span className="text-slate-200 font-bold break-words">{String(viewingRow[col.key] ?? 'N/A')}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setViewingRow(null)}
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
