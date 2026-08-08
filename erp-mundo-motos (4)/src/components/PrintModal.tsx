import React from 'react';
import { PrintDocumentData, Usuario } from '../types';
import { Printer, Download, X, Bike, CheckCircle, Shield } from 'lucide-react';

interface PrintModalProps {
  documentData: PrintDocumentData | null;
  onClose: () => void;
  currentUser: Usuario | null;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  documentData,
  onClose,
  currentUser
}) => {
  if (!documentData) return null;

  const handlePrint = () => {
    window.print();
  };

  const { type, record } = documentData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8 no-print-container">
        
        {/* Controls Header (Hidden during print) */}
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-red-500" />
            <h3 className="text-sm font-bold text-slate-100">
              Vista Previa de Impresión / Guardar PDF
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-950/50 flex items-center gap-2 transition active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>IMPRIMIR / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Paper View */}
        <div className="p-8 bg-white text-slate-900 font-sans print-container min-h-[600px]">
          
          {/* Header Branding */}
          <div className="border-b-2 border-red-600 pb-4 mb-6 flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-red-600 text-white p-3 rounded-xl font-black text-2xl tracking-wider">
                MM
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  CONCESIONARIO MUNDO MOTOS
                </h1>
                <p className="text-xs text-slate-600 font-semibold">
                  Mundo Motos Tolima S.A.S. — NIT: 900.123.456-7
                </p>
                <p className="text-[11px] text-slate-500">
                  Distribuidor Autorizado Honda — Chaparral / Planadas / Purificación / Ibagué
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase tracking-wider text-red-600 px-3 py-1 bg-red-50 border border-red-200 rounded-full inline-block mb-1">
                DOCUMENTO OFICIAL
              </span>
              <p className="text-xs font-bold text-slate-700">
                Fecha: {record?.fecha || record?.fecha_de_inicio || new Date().toISOString().split('T')[0]}
              </p>
            </div>
          </div>

          {/* Document Content Switcher */}
          {type === 'recibo' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-xs text-slate-500 font-medium">TIPO DE COMPROBANTE</span>
                  <h2 className="text-lg font-bold text-slate-900">RECIBO DE CAJA NO. #{record.numero_recibo}</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 font-medium">MONTO TOTAL</span>
                  <div className="text-2xl font-black text-emerald-700">
                    ${(record.entrada || record.salida || 0).toLocaleString()} COP
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Recibo a nombre de:</span>
                  <span className="text-slate-900 font-bold text-sm">{record.recibo_de_pertenencia}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Concepto del Pago:</span>
                  <span className="text-slate-900 font-bold text-sm">{record.concepto}</span>
                </div>
              </div>
            </div>
          )}

          {type === 'acta' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-xs text-slate-500 font-medium">DOCUMENTO DE ENTREGA</span>
                  <h2 className="text-lg font-bold text-slate-900">ACTA DE ENTREGA DE VEHÍCULO NO. #{record.acta}</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 font-medium font-bold text-emerald-600">ESTADO: {record.estado || 'COMPLETA'}</span>
                </div>
              </div>

              {/* Client Info */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase border-b pb-1">DATOS DEL COMPRADOR</h3>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div><span className="text-slate-500">Nombre:</span> <strong className="text-slate-900">{record.nombres} {record.apellidos}</strong></div>
                  <div><span className="text-slate-500">Documento:</span> <strong className="text-slate-900">{record.tipo_documento} {record.documento}</strong></div>
                  <div><span className="text-slate-500">Teléfono:</span> <strong className="text-slate-900">{record.telefono}</strong></div>
                  <div className="col-span-2"><span className="text-slate-500">Dirección:</span> <strong className="text-slate-900">{record.direccion}</strong></div>
                  <div><span className="text-slate-500">Correo:</span> <strong className="text-slate-900">{record.correo}</strong></div>
                </div>
              </div>

              {/* Motorcycle Info */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase border-b pb-1">ESPECIFICACIONES DEL VEHÍCULO</h3>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div><span className="text-slate-500">Motocicleta:</span> <strong className="text-slate-900">{record.moto}</strong></div>
                  <div><span className="text-slate-500">Color:</span> <strong className="text-slate-900">{record.color}</strong></div>
                  <div><span className="text-slate-500">Modelo:</span> <strong className="text-slate-900">{record.modelo}</strong></div>
                  <div><span className="text-slate-500">Número Chasis:</span> <strong className="text-slate-900">{record.chasis}</strong></div>
                  <div><span className="text-slate-500">Número Motor:</span> <strong className="text-slate-900">{record.motor}</strong></div>
                  <div><span className="text-slate-500">Placa / Rango:</span> <strong className="text-slate-900">{record.rango || 'En trámite'}</strong></div>
                </div>
              </div>

              {/* Liquidación */}
              <div className="border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase border-b pb-2 mb-2">RESUMEN DE LIQUIDACIÓN Y PAGO</h3>
                <table className="w-full text-xs">
                  <tbody>
                    <tr className="border-b"><td className="py-1 text-slate-600">Valor Motocicleta</td><td className="text-right font-bold">${Number(record.valor_moto || 0).toLocaleString()} COP</td></tr>
                    <tr className="border-b"><td className="py-1 text-slate-600">Efectivo Recibido</td><td className="text-right font-bold text-emerald-600">${Number(record.efectivo || 0).toLocaleString()} COP</td></tr>
                    <tr className="border-b"><td className="py-1 text-slate-600">Transferencia / Bancos</td><td className="text-right font-bold text-blue-600">${Number(record.transferencia || 0).toLocaleString()} COP</td></tr>
                    <tr className="border-b"><td className="py-1 text-slate-600">Desembolso Crédito ({record.consultora || 'Plataforma'})</td><td className="text-right font-bold text-purple-600">${Number(record.desembolso || 0).toLocaleString()} COP</td></tr>
                    <tr className="font-bold text-sm bg-slate-50"><td className="py-2">Deuda Pendiente Actual</td><td className="text-right py-2 text-red-600">${Number(record.deuda_actual || 0).toLocaleString()} COP</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {type === 'preventa' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-xs text-slate-500 font-medium">COMPROBANTE DE RESEÑA Y ENCARGO</span>
                  <h2 className="text-lg font-bold text-slate-900">PREVENTA NO. #{record.id_del_encargo}</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-amber-600 uppercase">ESTADO: {record.estado}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Cliente:</span>
                  <strong className="text-slate-900">{record.nombre} {record.apellido} (CC {record.cedula})</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Modelo Solicitado:</span>
                  <strong className="text-slate-900">{record.modelo} ({record.color}) - {record.tipo_de_moto}</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Total Abono Registrado:</span>
                  <strong className="text-emerald-700 text-sm">${Number(record.total_abono || 0).toLocaleString()} COP</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block font-semibold">Saldo Pendiente:</span>
                  <strong className="text-red-600 text-sm">${Number(record.deuda || 0).toLocaleString()} COP</strong>
                </div>
              </div>
            </div>
          )}

          {/* Signatures Section */}
          <div className="mt-12 pt-8 border-t border-slate-300 grid grid-cols-2 gap-12 text-xs">
            <div className="text-center">
              <div className="border-b border-slate-400 h-12 mb-2 flex items-end justify-center font-serif text-slate-400">
                Firma Autorizada Asesor
              </div>
              <p className="font-bold text-slate-800">{currentUser?.nombre_completo || 'Asesor Comercial'}</p>
              <p className="text-slate-500">Atención Concesionario Mundo Motos</p>
            </div>
            <div className="text-center">
              <div className="border-b border-slate-400 h-12 mb-2 flex items-end justify-center font-serif text-slate-400">
                Firma Cliente
              </div>
              <p className="font-bold text-slate-800">{record.nombre || record.nombres || record.recibo_de_pertenencia || 'Cliente'}</p>
              <p className="text-slate-500">C.C. / N.I.T. Conformidad de Registro</p>
            </div>
          </div>

          {/* Footer Note */}
          <div className="mt-8 text-[10px] text-slate-400 text-center border-t pt-2">
            Documento impreso desde ERP MUNDO MOTOS — Conexión directa Google Sheets. Conservar como comprobante.
          </div>

        </div>

      </div>
    </div>
  );
};
