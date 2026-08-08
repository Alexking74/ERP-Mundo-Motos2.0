import React, { useState } from 'react';
import { DocumentoDrive, Usuario } from '../types';
import { FolderGit2, Link as LinkIcon, Plus, ExternalLink, FileText, CheckCircle2, ShieldCheck, X } from 'lucide-react';

interface DriveDocumentsModalProps {
  relatedId?: string;
  moduleName?: string;
  documentos: DocumentoDrive[];
  onAddDocument: (doc: Partial<DocumentoDrive>) => Promise<void>;
  onClose?: () => void;
  currentUser: Usuario | null;
}

export const DriveDocumentsModal: React.FC<DriveDocumentsModalProps> = ({
  relatedId = 'GENERAL',
  moduleName = 'GENERAL',
  documentos,
  onAddDocument,
  onClose,
  currentUser
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<DocumentoDrive['tipo']>('CONTRATO');
  const [url, setUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const filteredDocs = documentos.filter(
    d => d.id_relacionado === relatedId || relatedId === 'ALL'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !url.trim()) return;

    setIsSaving(true);
    try {
      await onAddDocument({
        id: `DOC-${Date.now().toString().slice(-6)}`,
        id_relacionado: relatedId,
        modulo: moduleName,
        nombre_archivo: nombre,
        tipo: tipo,
        url: url,
        fecha_subida: new Date().toISOString().split('T')[0],
        subido_por: currentUser?.nombre_completo || 'Asesor ERP'
      });
      setNombre('');
      setUrl('');
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-950/80 border border-blue-800 text-blue-400 rounded-xl">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              Gestor Documental Google Drive
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
                ID: {relatedId}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Estructura oficial: ERP MUNDO MOTOS / {moduleName.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Vincular Documento Drive</span>
          </button>
          {onClose && (
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Form Add Document */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 animate-fadeIn">
          <h4 className="text-xs font-bold text-slate-200">Vinculación de Archivo en Google Drive / Apps Script</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Nombre del Archivo</label>
              <input
                type="text"
                placeholder="Ej: Contrato de Compraventa Firmado"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
                className="w-full bg-slate-900 text-slate-200 text-xs rounded-lg px-2.5 py-2 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Categoría Documental</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as any)}
                className="w-full bg-slate-900 text-slate-200 text-xs rounded-lg px-2.5 py-2 border border-slate-700"
              >
                <option value="CONTRATO">CONTRATO</option>
                <option value="DOCUMENTO_IDENTIDAD">DOCUMENTO IDENTIDAD</option>
                <option value="FIRMA">FIRMA</option>
                <option value="MATRICULA">MATRÍCULA</option>
                <option value="PREVENTAS">PREVENTAS</option>
                <option value="RECIBO">RECIBO</option>
                <option value="SOPORTE">SOPORTE</option>
                <option value="OTRO">OTRO</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Enlace Google Drive (URL)</label>
              <input
                type="url"
                placeholder="https://drive.google.com/file/d/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                className="w-full bg-slate-900 text-slate-200 text-xs rounded-lg px-2.5 py-2 border border-slate-700"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg"
            >
              {isSaving ? 'Guardando...' : 'Guardar Enlace'}
            </button>
          </div>
        </form>
      )}

      {/* List Documents */}
      <div className="space-y-2">
        {filteredDocs.length === 0 ? (
          <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-slate-800/80">
            <FolderGit2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400 font-medium">Sin documentos vinculados para el registro ID: {relatedId}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Haga clic en "Vincular Documento Drive" para relacionar un soporte PDF o imagen.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-900 text-blue-400 rounded-lg border border-slate-800">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-200">{doc.nombre_archivo}</h5>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span className="text-blue-400 font-semibold">{doc.tipo}</span>
                      <span>•</span>
                      <span>{doc.fecha_subida}</span>
                    </div>
                  </div>
                </div>

                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-slate-900 text-slate-300 hover:text-white hover:bg-blue-600/30 rounded-lg border border-slate-800 transition flex items-center gap-1 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Architecture Info */}
      <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>Estructura de almacenamiento carpetas Apps Script: ERP MUNDO MOTOS / CLIENTES / CONTRATOS / FIRMAS / MATRICULAS</span>
      </div>

    </div>
  );
};
