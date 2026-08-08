import fetch from 'node-fetch';

export const TEST_SPREADSHEET_ID = "1FV5guFgjUMGYrqNLMRs13iER4Q8xmv5RLzFFUs9UgJ0";

// Helper to clean raw cell values from GViz JSON
function cleanVal(cell: any): any {
  if (!cell || cell.v === null || cell.v === undefined) return "";
  if (typeof cell.v === "string" && cell.v.startsWith("Date(")) {
    const parts = cell.v.replace("Date(", "").replace(")", "").split(",");
    if (parts.length >= 3) {
      const year = parts[0].trim();
      const month = String(parseInt(parts[1].trim(), 10) + 1).padStart(2, "0");
      const day = String(parseInt(parts[2].trim(), 10)).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  }
  if (cell.f && typeof cell.v !== "number") return cell.f;
  return cell.v;
}

function parseNum(val: any): number {
  if (typeof val === "number") return val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]/g, "");
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

export async function fetchSheetRows(spreadsheetId: string, sheetName: string): Promise<any[][]> {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}&headers=0`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.includes("google.visualization.Query.setResponse")) return [];
    const jsonStr = text.substring(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const data = JSON.parse(jsonStr);
    if (data.status !== "ok" || !data.table || !data.table.rows) return [];
    return data.table.rows.map((r: any) => (r.c ? r.c.map(cleanVal) : []));
  } catch (err) {
    console.error(`Error fetching sheet ${sheetName}:`, err);
    return [];
  }
}

/**
 * Reads all 19 active sheets from Google Sheets and builds a DatabaseState object.
 * MODELO ANTERIOR RANGOS TRANSITO is historical and strictly excluded.
 */
export async function readFullDatabaseFromGoogleSheets(spreadsheetId: string = TEST_SPREADSHEET_ID) {
  const [
    preventasRows,
    recibosRows,
    devolucionesRows,
    perfilClientesRows,
    actasRows,
    matriculasRows,
    cortesRows,
    comisionesRows,
    letrasRows,
    salidaRepRows,
    llegadaRows,
    motosRows,
    gastosRows,
    estudiosRows,
    solicitadosRows,
    revisionesRows,
    usuariosRows,
    movimientosRows,
    eventosRows
  ] = await Promise.all([
    fetchSheetRows(spreadsheetId, "PREVENTAS"),
    fetchSheetRows(spreadsheetId, "RECIBOS"),
    fetchSheetRows(spreadsheetId, "DEVOLUCIONES"),
    fetchSheetRows(spreadsheetId, "PERFIL CLIENTES"),
    fetchSheetRows(spreadsheetId, "DATOS ACTAS"),
    fetchSheetRows(spreadsheetId, "MATRICULAS PARA TRANSITO"),
    fetchSheetRows(spreadsheetId, "CORTES DE VENTAS"),
    fetchSheetRows(spreadsheetId, "COMISIONES"),
    fetchSheetRows(spreadsheetId, "LETRAS"),
    fetchSheetRows(spreadsheetId, "SALIDA DE REPUESTOS"),
    fetchSheetRows(spreadsheetId, "LLEGADA INVENTARIO"),
    fetchSheetRows(spreadsheetId, "MOTOS EN SALA"),
    fetchSheetRows(spreadsheetId, "GASTOS"),
    fetchSheetRows(spreadsheetId, "REFERENCIAS ESTUDIOS"),
    fetchSheetRows(spreadsheetId, "PEDIDOS Y PRODUCTOS SOLICITADOS"),
    fetchSheetRows(spreadsheetId, "REVISIONES"),
    fetchSheetRows(spreadsheetId, "USUARIOS"),
    fetchSheetRows(spreadsheetId, "MOVIMIENTOS FINANCIEROS"),
    fetchSheetRows(spreadsheetId, "EVENTOS")
  ]);

  const db: any = {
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
    gastos: []
  };

  // 1. USUARIOS (Fila de inicio de datos: 3)
  usuariosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str2 = String(row[2] || "").toUpperCase();
    if (str0.includes("LISTA") || str2.includes("DOCUMENTO") || str0.includes("ID_USUARIO")) return;
    db.usuarios.push({
      _rawRow: row,
      id_usuario: parseNum(row[0]) || 1,
      id_usuario_str: String(row[0] || ""),
      nombre_completo: String(row[1] || ""),
      documento: String(row[2] || ""),
      usuario: String(row[3] || ""),
      contrasena: String(row[4] || ""),
      rol: String(row[5] || "Vendedor"),
      estado: String(row[6] || "Activo"),
      sede: String(row[7] || "Mundo Motos"),
      celular: String(row[8] || ""),
      correo: String(row[9] || ""),
      fecha_creacion: String(row[10] || ""),
      ultimo_acceso: String(row[11] || ""),
      creado_por: String(row[12] || ""),
      sesion_activa: String(row[13] || "No"),
      observaciones: String(row[14] || "")
    });
  });

  // 2. MOTOS EN SALA (Fila de inicio de datos: 3)
  motosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str1 = String(row[1] || "").toUpperCase();
    const str3 = String(row[3] || "").toUpperCase();
    if (str1.includes("CHASIS") || str3.includes("MOTO")) return;
    db.motos_en_sala.push({
      fecha_envio: String(row[0] || ""),
      numero_chasis: String(row[1] || ""),
      numero_motor: String(row[2] || ""),
      motocicleta: String(row[3] || ""),
      color: String(row[4] || ""),
      precio: parseNum(row[5]),
      modelo: String(row[6] || ""),
      cilindraje: String(row[7] || ""),
      vendida: String(row[8] || "NO").toUpperCase() === "SI" ? "SI" : "NO",
      sitio_de_donde_viene: String(row[9] || ""),
      confirmacion_de_llegada: String(row[10] || "CONFIRMADA"),
      salida: String(row[11] || ""),
      fecha_salida: String(row[12] || "")
    });
  });

  // 3. PREVENTAS (Fila de inicio de datos: 3)
  preventasRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str1 = String(row[1] || "").toUpperCase();
    const str3 = String(row[3] || "").toUpperCase();
    if (str1.includes("ID DEL ENCARGO") || str3.includes("COLOR") || str1.includes("DOCUMENTO")) return;
    db.preventas.push({
      fecha_de_inicio: String(row[0] || ""),
      id_del_encargo: String(row[1] || ""),
      modelo: String(row[2] || ""),
      color: String(row[3] || ""),
      tipo_de_moto: String(row[4] || ""),
      precio_moto: parseNum(row[5]),
      forma_de_pago: String(row[6] || ""),
      recibo: String(row[7] || ""),
      ingreso_efectivo: parseNum(row[8]),
      ingreso_bancarizado: parseNum(row[9]),
      moneda_digital: String(row[10] || ""),
      ingreso_desembolso: parseNum(row[11]),
      bancos: String(row[12] || ""),
      total_abono: parseNum(row[13]),
      cedula: String(row[14] || ""),
      nombre: String(row[15] || ""),
      apellido: String(row[16] || ""),
      telefono: String(row[17] || ""),
      correo: String(row[18] || ""),
      direccion: String(row[19] || ""),
      salida_dinero: String(row[20] || ""),
      valor_salida: parseNum(row[21]),
      detalles_salida: String(row[22] || ""),
      deuda: parseNum(row[23]),
      estado: String(row[24] || "ACTIVA").toUpperCase(),
      fecha_termino_de_pagar: String(row[25] || "")
    });
  });

  // 4. DATOS ACTAS (Fila de inicio de datos: 3)
  actasRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str1 = String(row[1] || "").toUpperCase();
    if (str0.includes("DATOS ACTAS") || str1.includes("ACTA")) return;
    db.actas.push({
      fecha: String(row[0] || ""),
      acta: String(row[1] || ""),
      declarante: String(row[2] || ""),
      tipo_documento: String(row[3] || ""),
      documento: String(row[4] || ""),
      nombres: String(row[5] || ""),
      apellidos: String(row[6] || ""),
      telefono: String(row[7] || ""),
      telefono_2: String(row[8] || ""),
      direccion: String(row[9] || ""),
      correo: String(row[10] || ""),
      moto: String(row[11] || ""),
      color: String(row[12] || ""),
      modelo: String(row[13] || ""),
      motor: String(row[14] || ""),
      chasis: String(row[15] || ""),
      cilindraje: String(row[16] || ""),
      valor_moto: parseNum(row[17]),
      recibos: String(row[18] || ""),
      efectivo: parseNum(row[19]),
      transferencia: parseNum(row[20]),
      plataforma_digital: String(row[21] || ""),
      desembolso: parseNum(row[22]),
      consultora: String(row[23] || ""),
      total_recibido: parseNum(row[24]),
      accesorio_principal: String(row[25] || ""),
      recibo_accesorio: String(row[26] || ""),
      accesorios_adicionales: String(row[27] || ""),
      referencias: String(row[28] || ""),
      valor_accesorios: parseNum(row[29]),
      valor_recibido_accesorios: parseNum(row[30]),
      papeleria: String(row[31] || ""),
      titular_documentos: String(row[32] || ""),
      rango: String(row[33] || ""),
      estado: String(row[34] || "Completa"),
      deuda_actual: parseNum(row[35])
    });
  });

  // 5. RECIBOS (Fila de inicio de datos: 3)
  recibosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str1 = String(row[1] || "").toUpperCase();
    const str2 = String(row[2] || "").toUpperCase();
    if (str0.includes("TABLA") || str1.includes("RECIBO") || str2.includes("RECIBO DE PERTENENCIA")) return;
    db.recibos.push({
      fecha: String(row[0] || ""),
      numero_recibo: String(row[1] || ""),
      recibo_de_pertenencia: String(row[2] || ""),
      concepto: String(row[3] || ""),
      entrada: parseNum(row[4]),
      salida: parseNum(row[5]),
      estados_adicionales: String(row[6] || "")
    });
  });

  // 6. DEVOLUCIONES (Fila de inicio de datos: 3)
  devolucionesRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("FECHA")) return;
    db.devoluciones.push({
      fecha_devolucion: String(row[0] || ""),
      sede: String(row[1] || ""),
      sector: String(row[2] || ""),
      modulo_origen: String(row[3] || ""),
      tipo_documento: String(row[4] || ""),
      numero_documento: String(row[5] || ""),
      nombres: String(row[6] || ""),
      apellidos: String(row[7] || ""),
      telefono: String(row[8] || ""),
      correo: String(row[9] || ""),
      motivo: String(row[10] || ""),
      monto: parseNum(row[11]),
      metodo_devolucion: String(row[12] || ""),
      estado: String(row[13] || "Procesada"),
      autorizo: String(row[14] || ""),
      observaciones: String(row[15] || "")
    });
  });

  // 7. PERFIL CLIENTES (Fila de inicio de datos: 3)
  perfilClientesRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("TIPO")) return;
    db.perfil_clientes.push({
      tipo_documento: String(row[0] || ""),
      numero_documento: String(row[1] || ""),
      nombres: String(row[2] || ""),
      apellidos: String(row[3] || ""),
      telefono_principal: String(row[4] || ""),
      telefono_secundario: String(row[5] || ""),
      correo: String(row[6] || ""),
      direccion: String(row[7] || ""),
      barrio: String(row[8] || ""),
      ciudad: String(row[9] || ""),
      departamento: String(row[10] || ""),
      fecha_registro: String(row[11] || ""),
      estado_cliente: String(row[12] || "Activo"),
      total_compras: parseNum(row[13]),
      total_deuda: parseNum(row[14])
    });
  });

  // 8. MATRICULAS PARA TRANSITO (Fila de inicio de datos: 3)
  matriculasRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str1 = String(row[1] || "").toUpperCase();
    const str5 = String(row[5] || "").toUpperCase();
    if (str1.includes("RANGO") || str5.includes("DOCUMENTO")) return;
    db.matriculas.push({
      fecha: String(row[0] || ""),
      rango: String(row[1] || ""),
      nombre: String(row[2] || ""),
      apellidos: String(row[3] || ""),
      tipo_documento: String(row[4] || ""),
      documento: String(row[5] || ""),
      celular: String(row[6] || ""),
      motocicleta: String(row[7] || ""),
      motor: String(row[8] || ""),
      chasis: String(row[9] || ""),
      modelo: String(row[10] || ""),
      cilindraje: String(row[11] || ""),
      ciudad: String(row[12] || ""),
      transito: String(row[13] || ""),
      impuesto: parseNum(row[14]),
      valor: parseNum(row[15]),
      notas: String(row[16] || ""),
      estado: String(row[17] || "Pendiente")
    });
  });

  // 9. CORTES DE VENTAS (Fila de inicio de datos: 3)
  cortesRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("#TIQUE") || str0.includes("TICKET")) return;
    db.cortes_de_ventas.push({
      ticket: String(row[0] || ""),
      fecha: String(row[1] || ""),
      base_del_dia: parseNum(row[2]),
      entrada_efectivo_repuestos: parseNum(row[3]),
      entrada_transferencia_repuestos: parseNum(row[4]),
      entrada_efectivo_motos: parseNum(row[5]),
      entrada_transferencia_motos: parseNum(row[6]),
      entrada_estudios_motos: parseNum(row[7]),
      salidas_totales: parseNum(row[8]),
      sobrante: parseNum(row[9]),
      faltante: parseNum(row[10]),
      valor_total: parseNum(row[11])
    });
  });

  // 10. COMISIONES (Fila de inicio de datos: 3)
  comisionesRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str1 = String(row[1] || "").toUpperCase();
    if (str1.includes("MOTO")) return;
    db.comisiones.push({
      fecha: String(row[0] || ""),
      moto: String(row[1] || ""),
      valor: parseNum(row[2]),
      porc_iva: String(row[3] || ""),
      valor_iva: parseNum(row[4]),
      valor_sin_iva: parseNum(row[5]),
      porc_ganancia: String(row[6] || ""),
      valor_ganancia: parseNum(row[7])
    });
  });

  // 11. LETRAS (Fila de inicio de datos: 3)
  letrasRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str4 = String(row[4] || "").toUpperCase();
    if (str4.includes("FORMA")) return;
    db.letras.push({
      casillero: String(row[0] || ""),
      numero_letras: String(row[1] || ""),
      fecha: String(row[2] || ""),
      num_letra_pagar: String(row[3] || ""),
      forma_pago: String(row[4] || ""),
      recibo: String(row[5] || ""),
      valor_letra: parseNum(row[6]),
      total_recibido: parseNum(row[7]),
      fecha_pago: String(row[8] || ""),
      estado: String(row[9] || "Al día"),
      observaciones: String(row[10] || "")
    });
  });

  // 12. SALIDA DE REPUESTOS (Fila de inicio de datos: 3)
  salidaRepRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str1 = String(row[1] || "").toUpperCase();
    if (str0.includes("SALIDA") || str1.includes("REFERENCIA")) return;
    db.salida_de_repuestos.push({
      fecha: String(row[0] || ""),
      referencia: String(row[1] || ""),
      producto: String(row[2] || ""),
      marca_departamento: String(row[3] || ""),
      cantidad: parseNum(row[4]),
      formas_de_pago: String(row[5] || "Efectivo"),
      efectivo: parseNum(row[6]),
      transferencia: parseNum(row[7]),
      precio: parseNum(row[8]),
      valor_total: parseNum(row[9])
    });
  });

  // 13. LLEGADA INVENTARIO (Fila de inicio de datos: 3)
  llegadaRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str2 = String(row[2] || "").toUpperCase();
    if (str0.includes("REGISTRO") || str2.includes("PRODUCTOS")) return;
    db.llegada_de_repuestos.push({
      fecha: String(row[0] || ""),
      referencia: String(row[1] || ""),
      producto: String(row[2] || ""),
      marca_departamento: String(row[3] || "") || String(row[4] || ""),
      cantidad: parseNum(row[5]),
      precio_venta: parseNum(row[6]),
      valor_total: parseNum(row[7]),
      confirmacion_de_llegada: String(row[8] || "CONFIRMADA")
    });
  });

  // 14. GASTOS (Fila de inicio de datos: 3)
  gastosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("FECHA")) return;
    const item = {
      fecha: String(row[0] || ""),
      recibo: String(row[1] || ""),
      razon: String(row[2] || ""),
      valor: parseNum(row[3]),
      otros: String(row[4] || ""),
      persona_externa_valor: parseNum(row[5])
    };
    db.gastos.push(item);
    db.salidas_externas.push({
      fecha: item.fecha,
      cuenta: item.recibo,
      operacion: item.razon,
      valor_consignacion: item.valor,
      otros_gastos: item.otros,
      valor_gasto: item.persona_externa_valor
    });
  });

  // 15. REFERENCIAS ESTUDIOS (Fila de inicio de datos: 3)
  estudiosRows.slice(2).forEach((row) => {
    if (!row || row.length < 1) return;
    const str1 = String(row[1] || "").toUpperCase();
    if (str1.includes("DOCUMENTO")) return;
    db.referencias_estudios.push({
      no: parseNum(row[0]),
      documento: String(row[1] || ""),
      nombres_completos_cliente: String(row[2] || ""),
      nombre_referencia_1: String(row[3] || ""),
      direccion_1: String(row[4] || ""),
      barrio_1: String(row[5] || ""),
      telefono_1: String(row[6] || ""),
      nombre_referencia_2: String(row[7] || ""),
      direccion_2: String(row[8] || ""),
      barrio_2: String(row[9] || ""),
      telefono_2: String(row[10] || ""),
      plataforma: String(row[11] || ""),
      acta: String(row[12] || "")
    });
  });

  // 16. PEDIDOS Y PRODUCTOS SOLICITADOS (Fila de inicio de datos: 3)
  solicitadosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    const str4 = String(row[4] || "").toUpperCase();
    if (str0.includes("TABLA") || str4.includes("REFERENCIA")) return;
    db.repuestos_solicitados.push({
      fecha: String(row[0] || ""),
      razon: String(row[1] || "NO HAY"),
      cantidad: parseNum(row[2]),
      moto: String(row[3] || ""),
      referencia: String(row[4] || ""),
      producto: String(row[5] || ""),
      documento: String(row[6] || ""),
      nombre: String(row[7] || ""),
      apellidos: String(row[8] || ""),
      telefono: String(row[9] || ""),
      valor: parseNum(row[10]),
      abono_efectivo: parseNum(row[11]),
      abono_transferencia: parseNum(row[12]),
      recibo: String(row[13] || ""),
      estado: String(row[14] || "PENDIENTE")
    });
  });

  // 17. REVISIONES (Fila de inicio de datos: 3)
  revisionesRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("KM")) return;
    db.revisiones.push({
      km: String(row[0] || ""),
      razon: String(row[1] || ""),
      mes: String(row[2] || ""),
      estado: String(row[3] || "Pendiente"),
      fecha_compra: String(row[4] || ""),
      fecha_servicio: String(row[5] || ""),
      nombre: String(row[6] || ""),
      apellidos: String(row[7] || ""),
      cedula: String(row[8] || ""),
      correo: String(row[9] || ""),
      direccion: String(row[10] || ""),
      telefono: String(row[11] || ""),
      moto: String(row[12] || ""),
      motor: String(row[13] || ""),
      chasis: String(row[14] || ""),
      modelo: String(row[15] || ""),
      color: String(row[16] || ""),
      cilindraje: String(row[17] || ""),
      placa: String(row[18] || ""),
      ciudad: String(row[19] || "")
    });
  });

  // 18. MOVIMIENTOS FINANCIEROS (Fila de inicio de datos: 3)
  movimientosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("ID")) return;
    db.movimientos_financieros.push({
      id_movimiento: String(row[0] || ""),
      fecha: String(row[1] || ""),
      hora: String(row[2] || ""),
      sede: String(row[3] || ""),
      tipo_movimiento: String(row[4] || ""),
      modulo_origen: String(row[5] || ""),
      documento_cliente: String(row[6] || ""),
      nombre_cliente: String(row[7] || ""),
      concepto: String(row[8] || ""),
      valor_entrada: parseNum(row[9]),
      valor_salida: parseNum(row[10]),
      metodo_pago: String(row[11] || ""),
      numero_recibo: String(row[12] || ""),
      usuario_registro: String(row[13] || ""),
      estado: String(row[14] || "Completado"),
      comprobante: String(row[15] || "")
    });
  });

  // 19. EVENTOS (Fila de inicio de datos: 3)
  eventosRows.slice(2).forEach((row) => {
    if (!row || row.length < 2) return;
    const str0 = String(row[0] || "").toUpperCase();
    if (str0.includes("TABLA") || str0.includes("ID")) return;
    db.eventos.push({
      id: parseNum(row[0]),
      fecha: String(row[1] || ""),
      hora: String(row[2] || ""),
      usuario: String(row[3] || ""),
      rol: String(row[4] || ""),
      modulo: String(row[5] || ""),
      accion: String(row[6] || ""),
      prioridad: String(row[7] || "VERDE"),
      campo: String(row[8] || ""),
      valor_anterior: String(row[9] || ""),
      valor_nuevo: String(row[10] || ""),
      motivo: String(row[11] || ""),
      estado: String(row[12] || "Pendiente")
    });
  });

  return db;
}

/**
 * Sends write / update command to Google Apps Script Web App URL if configured
 */
export async function sendAppsScriptCommand(appsScriptUrl: string, payload: any) {
  try {
    const res = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err: any) {
    console.error("Error sending Apps Script command:", err);
    return { success: false, error: err.message };
  }
}
