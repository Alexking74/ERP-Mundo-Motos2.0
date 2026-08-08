import express from "express";
import path from "path";
import fs from "fs/promises";
import { createServer as createViteServer } from "vite";
import { readFullDatabaseFromGoogleSheets, sendAppsScriptCommand, TEST_SPREADSHEET_ID } from "./server/googleSheets.js";

const app = express();
const PORT = 3000;
const DEFAULT_DB_FILE = path.join(process.cwd(), "db.json");

// Environment variable for Apps Script Web App URL if deployed
const APPS_SCRIPT_URL = process.env.GOOGLE_APPS_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbzZ-Nl4eOzFSDl6_HML7vRsIH08RSEMe1GlkjZb5CGqKKziQybip1Ty8FpelseYj0VY/exec";

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

function getDbFilePath(sedeId?: string): string {
  if (!sedeId) return DEFAULT_DB_FILE;
  const clean = sedeId.toLowerCase().replace(/[^a-z0-9_]/g, "_");
  if (!clean || clean === "mundo_motos") {
    return path.join(process.cwd(), "db_mundo_motos.json");
  }
  return path.join(process.cwd(), `db_${clean}.json`);
}

// Helper to read DB
async function readDB(sedeId?: string) {
  const filePath = getDbFilePath(sedeId);
  try {
    const data = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(data);
    if (!parsed.gastos) parsed.gastos = [];
    return parsed;
  } catch (error) {
    try {
      const defaultData = await fs.readFile(DEFAULT_DB_FILE, "utf-8");
      const parsed = JSON.parse(defaultData);
      if (!parsed.gastos) parsed.gastos = [];
      await fs.writeFile(filePath, JSON.stringify(parsed, null, 2), "utf-8");
      return parsed;
    } catch (e) {
      console.error("Error reading database file, returning default schema", e);
      return {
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
        gastos: []
      };
    }
  }
}

// Helper to write DB
async function writeDB(data: any, sedeId?: string) {
  const filePath = getDbFilePath(sedeId);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// Helper to record an Event to the DB
async function logEvent(
  db: any,
  usuarioName: string,
  rol: string,
  modulo: string,
  accion: string,
  prioridad: "VERDE" | "AMARILLA" | "ROJA",
  campo: string,
  valorAnterior: string,
  valorNuevo: string,
  motivo: string
) {
  const nextId = db.eventos && db.eventos.length > 0 
    ? Math.max(...db.eventos.map((e: any) => e.id || 0)) + 1 
    : 1;

  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0];

  const newEvent = {
    id: nextId,
    fecha: dateStr,
    hora: timeStr,
    usuario: usuarioName,
    rol: rol,
    modulo: modulo,
    accion: accion,
    prioridad: prioridad,
    campo: campo,
    valor_anterior: valorAnterior,
    valor_nuevo: valorNuevo,
    motivo: motivo,
    estado: "Pendiente"
  };

  if (!db.eventos) db.eventos = [];
  db.eventos.push(newEvent);
}

// API Routes
app.get("/api/db", async (req, res) => {
  const sedeId = (req.query.sede as string) || (req.headers["x-sede-id"] as string) || "mundo_motos";
  const localDb = await readDB(sedeId);

  try {
    // Attempt real-time fetch from Google Sheets test copy
    const sheetsDb = await readFullDatabaseFromGoogleSheets(TEST_SPREADSHEET_ID);

    // Merge Google Sheets data over local DB, keeping default users if sheets are empty
    const mergedDb = { ...localDb };

    Object.keys(sheetsDb).forEach((key) => {
      if (Array.isArray(sheetsDb[key]) && sheetsDb[key].length > 0) {
        mergedDb[key] = sheetsDb[key];
      }
    });

    // Save synced data to local db cache
    await writeDB(mergedDb, sedeId);

    res.json(mergedDb);
  } catch (error: any) {
    console.warn("Google Sheets fetch warning, falling back to local db.json cache:", error.message);
    res.json(localDb);
  }
});

app.get("/api/sheets/status", async (req, res) => {
  try {
    const sheetsDb = await readFullDatabaseFromGoogleSheets(TEST_SPREADSHEET_ID);
    const summary: any = {};
    Object.keys(sheetsDb).forEach((k) => {
      if (Array.isArray(sheetsDb[k])) {
        summary[k] = sheetsDb[k].length;
      }
    });

    res.json({
      success: true,
      spreadsheetId: TEST_SPREADSHEET_ID,
      appsScriptConfigured: Boolean(APPS_SCRIPT_URL),
      appsScriptUrl: APPS_SCRIPT_URL || "No configurado aún en .env (GOOGLE_APPS_SCRIPT_URL)",
      recordsCountBySheet: summary
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/sheets/append", async (req, res) => {
  const { sheetName, rowData, sede } = req.body;
  const sedeId = sede || "mundo_motos";

  if (!sheetName || !rowData) {
    return res.status(400).json({ error: "Faltan parametros sheetName o rowData" });
  }

  // If Apps Script URL is configured, send to Google Sheets Web App
  let gsResult: any = { success: false, mode: "local_cache_only" };
  if (APPS_SCRIPT_URL) {
    gsResult = await sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "appendRow",
      sheetName,
      rowData
    });
  }

  res.json({
    success: true,
    sheetName,
    googleSheetsResponse: gsResult,
    note: APPS_SCRIPT_URL ? "Enviado a Google Sheets" : "Registrado en cache local. Para enviar a Google Sheets de forma directa requiere despliegue de Apps Script."
  });
});

app.post("/api/sheets/update", async (req, res) => {
  const { sheetName, searchColIndex, searchValue, updateData, sede } = req.body;
  if (!sheetName || searchColIndex === undefined || !searchValue || !updateData) {
    return res.status(400).json({ error: "Faltan parametros requeridos para actualización" });
  }

  let gsResult: any = { success: false, mode: "local_cache_only" };
  if (APPS_SCRIPT_URL) {
    gsResult = await sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "updateRow",
      sheetName,
      searchColIndex,
      searchValue,
      updateData
    });
  }

  res.json({
    success: true,
    sheetName,
    searchValue,
    googleSheetsResponse: gsResult,
    note: APPS_SCRIPT_URL ? "Actualizado en Google Sheets" : "Actualizado en cache local. Para actualización directa en Google Sheets requiere despliegue de Apps Script."
  });
});

app.post("/api/db", async (req, res) => {
  try {
    const sedeId = (req.query.sede as string) || (req.headers["x-sede-id"] as string) || req.body?.sede;
    const newDb = req.body;
    await writeDB(newDb, sedeId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/db/save", async (req, res) => {
  try {
    const sedeId = (req.query.sede as string) || (req.headers["x-sede-id"] as string) || req.body?.sede;
    const newDb = req.body;
    await writeDB(newDb, sedeId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Authentication endpoint (Real-time Google Sheets validation)
app.post("/api/login", async (req, res) => {
  const { usuario, contrasena, sede: requestedSede } = req.body;
  if (!usuario || !contrasena) {
    return res.status(400).json({ success: false, error: "Usuario y contraseña son requeridos" });
  }

  const sedeId = (req.query.sede as string) || (req.headers["x-sede-id"] as string) || requestedSede || "mundo_motos";
  let sheetsDb: any = null;

  try {
    sheetsDb = await readFullDatabaseFromGoogleSheets(TEST_SPREADSHEET_ID);
  } catch (err: any) {
    console.error("Error connecting to Google Sheets during login:", err.message);
  }

  if (!sheetsDb || !Array.isArray(sheetsDb.usuarios) || sheetsDb.usuarios.length === 0) {
    return res.status(503).json({
      success: false,
      error: "NO SE PUDO VERIFICAR LA BASE DE USUARIOS. VERIFIQUE LA CONEXIÓN CON GOOGLE SHEETS."
    });
  }

  // Find user by username
  const user = sheetsDb.usuarios.find(
    (u: any) => u && u.usuario && u.usuario.toString().trim().toLowerCase() === usuario.trim().toLowerCase()
  );

  if (!user || String(user.contrasena || "").trim() !== contrasena.trim()) {
    return res.status(401).json({ success: false, error: "Usuario o contraseña incorrectos" });
  }

  const estadoUpper = String(user.estado || "").trim().toUpperCase();
  if (estadoUpper !== "ACTIVO" && estadoUpper !== "ACTIVE") {
    return res.status(403).json({
      success: false,
      error: `La cuenta del usuario '${usuario}' se encuentra ${user.estado || 'Inactiva'}. Acceso denegado.`
    });
  }

  // Normalize role
  const rawRol = String(user.rol || "Vendedor").trim().toUpperCase();
  let formattedRol: 'Administrador' | 'Vendedor' | 'Asesor' | 'Sala' = 'Vendedor';
  if (rawRol.includes("ADMIN")) formattedRol = 'Administrador';
  else if (rawRol.includes("ASESOR")) formattedRol = 'Asesor';
  else if (rawRol.includes("SALA")) formattedRol = 'Sala';
  else if (rawRol.includes("VENDEDOR")) formattedRol = 'Vendedor';

  const now = new Date();
  const nowStr = now.toISOString().replace("T", " ").substring(0, 19);
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0];

  // Update Google Sheets via Apps Script if configured
  if (APPS_SCRIPT_URL) {
    const updateCols = Array.isArray(user._rawRow) ? [...user._rawRow] : new Array(15).fill("");
    while (updateCols.length < 15) updateCols.push("");
    updateCols[0] = user.id_usuario_str || user._rawRow?.[0] || "";
    updateCols[1] = user.nombre_completo || "";
    updateCols[2] = user.documento || "";
    updateCols[3] = user.usuario || "";
    updateCols[4] = user.contrasena || "";
    updateCols[5] = user.rol || "";
    updateCols[6] = user.estado || "";
    updateCols[7] = user.sede || "";
    updateCols[8] = user.celular || "";
    updateCols[9] = user.correo || "";
    updateCols[10] = user.fecha_creacion || "";
    updateCols[11] = nowStr;
    updateCols[12] = user.creado_por || "";
    updateCols[13] = "Sí";
    updateCols[14] = user.observaciones || "";

    sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "updateRow",
      sheetName: "USUARIOS",
      searchColIndex: 3,
      searchValue: user.usuario,
      updateData: updateCols
    }).catch(e => console.warn("Login updateRow warning:", e));

    const eventRow = [
      Date.now(),
      dateStr,
      timeStr,
      user.nombre_completo || usuario,
      formattedRol,
      "USUARIOS",
      "Iniciar Sesión",
      "VERDE",
      "Sesión",
      "Cerrada",
      "Abierta",
      "Inicio de sesión exitoso en el ERP",
      "ÉXITO"
    ];
    sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "appendRow",
      sheetName: "EVENTOS",
      rowData: eventRow
    }).catch(e => console.warn("Login appendRow event warning:", e));
  }

  res.json({
    success: true,
    user: {
      id_usuario: user.id_usuario,
      nombre_completo: user.nombre_completo || usuario,
      documento: user.documento || "",
      usuario: user.usuario,
      rol: formattedRol,
      sede: user.sede || sedeId,
      celular: user.celular || "",
      correo: user.correo || ""
    }
  });
});

app.post("/api/logout", async (req, res) => {
  const { username, sede: requestedSede, nombreCompleto, rol } = req.body;
  if (APPS_SCRIPT_URL && username) {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = now.toTimeString().split(" ")[0];

    const updateCols = new Array(15).fill(null);
    updateCols[13] = "No";
    sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "updateRow",
      sheetName: "USUARIOS",
      searchColIndex: 3,
      searchValue: username,
      updateData: updateCols
    }).catch(e => console.warn("Logout updateRow warning:", e));

    const eventRow = [
      Date.now(),
      dateStr,
      timeStr,
      nombreCompleto || username,
      rol || "Usuario",
      "USUARIOS",
      "Cerrar Sesión",
      "VERDE",
      "Sesión",
      "Abierta",
      "Cerrada",
      "Cierre de sesión manual en el ERP",
      "ÉXITO"
    ];
    sendAppsScriptCommand(APPS_SCRIPT_URL, {
      action: "appendRow",
      sheetName: "EVENTOS",
      rowData: eventRow
    }).catch(e => console.warn("Logout appendRow event warning:", e));
  }

  res.json({ success: true });
});

// Serve Google Apps Script deployable codes
app.get("/api/apps-script-code", (req, res) => {
  res.json({
    codigoGs: getCodigoGs(),
    erpHtml: getErpHtml()
  });
});

// Return the Apps Script companion Código.gs
function getCodigoGs() {
  return `/**
 * ERP MUNDO MOTOS - BACKEND OFICIAL GOOGLE APPS SCRIPT (Código.gs)
 * Auditado y sincronizado con EMPALME_MAESTRO.md y la estructura real de Google Sheets.
 */

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === "readAll") {
    return ContentService.createTextOutput(getCompleteDatabase())
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (action === "searchDocument") {
    var doc = e.parameter.documento;
    return ContentService.createTextOutput(JSON.stringify(searchClientByDocument(doc)))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var template = HtmlService.createTemplateFromFile('ERP');
  return template.evaluate()
    .setTitle('ERP Concesionario Mundo Motos')
    .setSandboxMode(HtmlService.SandboxMode.IFRAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    var contents = JSON.parse(e.postData.contents);
    var action = contents.action;
    
    if (action === "readAll") {
      return ContentService.createTextOutput(getCompleteDatabase())
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "searchDocument") {
      return ContentService.createTextOutput(JSON.stringify(searchClientByDocument(contents.documento)))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "appendRow") {
      var res = insertRowInSheet(contents.sheetName, contents.rowData);
      return ContentService.createTextOutput(JSON.stringify(res))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "updateRow") {
      var res = updateRowInSheet(contents.sheetName, contents.searchColIndex, contents.searchValue, contents.updateData);
      return ContentService.createTextOutput(JSON.stringify(res))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "deleteRow") {
      var res = deleteRowInSheet(contents.sheetName, contents.searchColIndex, contents.searchValue);
      return ContentService.createTextOutput(JSON.stringify(res))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: "Accion invalida" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Regla universal de Google Sheets:
 * Fila 1 = Nombre/banner de la tabla.
 * Fila 2 = Encabezados de columnas.
 * Fila 3 = Primer registro real de información.
 */
function getStartRowForSheet(sheetName) {
  return 3;
}

/**
 * Retorna todos los datos de las 19 hojas funcionales del ERP respetando la regla universal de inicio en Fila 3.
 * Excluye la hoja historica MODELO ANTERIOR RANGOS TRANSITO.
 */
function getCompleteDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = [
    "PREVENTAS",
    "RECIBOS",
    "DEVOLUCIONES",
    "PERFIL CLIENTES",
    "DATOS ACTAS",
    "MATRICULAS PARA TRANSITO",
    "CORTES DE VENTAS",
    "COMISIONES",
    "LETRAS",
    "SALIDA DE REPUESTOS",
    "LLEGADA INVENTARIO",
    "MOTOS EN SALA",
    "GASTOS",
    "REFERENCIAS ESTUDIOS",
    "PEDIDOS Y PRODUCTOS SOLICITADOS",
    "REVISIONES",
    "USUARIOS",
    "MOVIMIENTOS FINANCIEROS",
    "EVENTOS"
  ];
  
  var result = {};
  
  sheets.forEach(function(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      result[sheetName] = [];
      return;
    }
    
    var startRow = 3;
    var lastRow = sheet.getLastRow();
    var lastColumn = sheet.getLastColumn();
    
    if (lastRow < startRow) {
      result[sheetName] = [];
      return;
    }
    
    var data = sheet.getRange(startRow, 1, lastRow - startRow + 1, lastColumn).getValues();
    result[sheetName] = data;
  });
  
  return JSON.stringify(result);
}

/**
 * Inserta una fila respetando la estructura real de la hoja y evitando saltar filas por bordes o formatos vacios.
 */
function insertRowInSheet(sheetName, rowData) {
  var allowedSheets = getActiveSheets();
  if (allowedSheets.indexOf(sheetName) === -1) {
    return { success: false, message: "ACCESO DENEGADO: La hoja '" + sheetName + "' no esta permitida o esta prohibida." };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error("La hoja " + sheetName + " no existe.");
  
  var startRow = 3;
  var lastRow = sheet.getLastRow();
  
  // Determinar la proxima fila disponible
  var targetRow = Math.max(startRow, lastRow + 1);
  
  // Escribir en la posicion correspondiente sin sobreescribir titulos
  sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
  return { success: true, insertedRow: targetRow };
}

/**
 * Actualiza una fila buscando por una columna/clave especifica sin borrar formulas en celdas no enviadas (null).
 */
function updateRowInSheet(sheetName, searchColIndex, searchValue, updateData) {
  var allowedSheets = getActiveSheets();
  if (allowedSheets.indexOf(sheetName) === -1) {
    return { success: false, message: "ACCESO DENEGADO: La hoja '" + sheetName + "' no esta permitida o esta prohibida." };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error("La hoja " + sheetName + " no existe.");
  
  var startRow = 3;
  var lastRow = sheet.getLastRow();
  if (lastRow < startRow) return { success: false, message: "Sin datos en la hoja" };
  
  var range = sheet.getRange(startRow, 1, lastRow - startRow + 1, sheet.getLastColumn());
  var values = range.getValues();
  
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][searchColIndex]).trim() === String(searchValue).trim()) {
      var rowNum = startRow + i;
      
      // Si updateData es un array completo, actualizamos celda por celda respetando valores null
      if (Array.isArray(updateData)) {
        for (var col = 0; col < updateData.length; col++) {
          if (updateData[col] !== null && updateData[col] !== undefined) {
            sheet.getRange(rowNum, col + 1).setValue(updateData[col]);
          }
        }
      }
      return { success: true, updatedRow: rowNum };
    }
  }
  
  return { success: false, message: "Llave de busqueda no encontrada" };
}

/**
 * Lista oficial de las 19 hojas permitidas en el ERP
 */
function getActiveSheets() {
  return [
    "PREVENTAS",
    "RECIBOS",
    "DEVOLUCIONES",
    "PERFIL CLIENTES",
    "DATOS ACTAS",
    "MATRICULAS PARA TRANSITO",
    "CORTES DE VENTAS",
    "COMISIONES",
    "LETRAS",
    "SALIDA DE REPUESTOS",
    "LLEGADA INVENTARIO",
    "MOTOS EN SALA",
    "GASTOS",
    "REFERENCIAS ESTUDIOS",
    "PEDIDOS Y PRODUCTOS SOLICITADOS",
    "REVISIONES",
    "USUARIOS",
    "MOVIMIENTOS FINANCIEROS",
    "EVENTOS"
  ];
}

/**
 * Elimina un registro de forma generica en cualquiera de las 19 hojas permitidas.
 * Respeta estrictamente la Regla Universal:
 * - Fila 1: Banner / Titulo (PROTEGIDA)
 * - Fila 2: Encabezados (PROTEGIDA)
 * - Fila 3 en adelante: Registros reales
 * 
 * Si encuentra multiples coincidencias, NO elimina automaticamente y solicita una identificacion mas especifica.
 * Rechaza inmediatamente cualquier hoja prohibida o fuera de getActiveSheets().
 */
function deleteRowInSheet(sheetName, searchColIndex, searchValue) {
  var allowedSheets = getActiveSheets();
  
  // 1. Validar que la hoja pertenezca a la lista oficial permitida
  if (allowedSheets.indexOf(sheetName) === -1) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "ACCESO DENEGADO: La hoja '" + sheetName + "' no esta permitida o esta prohibida."
    };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "ERROR: La hoja '" + sheetName + "' no existe en el libro de trabajo."
    };
  }

  var startRow = 3; // Fila 3 es el primer registro real
  var lastRow = sheet.getLastRow();
  
  if (lastRow < startRow) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "Sin registros reales en la hoja '" + sheetName + "' (Inicia en fila 3)."
    };
  }

  var numRows = lastRow - startRow + 1;
  var lastColumn = sheet.getLastColumn();
  if (lastColumn < 1) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "La hoja '" + sheetName + "' no contiene columnas."
    };
  }

  var range = sheet.getRange(startRow, 1, numRows, lastColumn);
  var values = range.getValues();
  
  var matchingRows = [];
  var searchValStr = String(searchValue).trim();

  // Buscar entre los registros reales (Fila 3 en adelante)
  for (var i = 0; i < values.length; i++) {
    var cellValue = String(values[i][searchColIndex] || "").trim();
    if (cellValue === searchValStr) {
      matchingRows.push(startRow + i); // Numero de fila real en la hoja
    }
  }

  // Si existen varias coincidencias, NO eliminarlas automaticamente
  if (matchingRows.length > 1) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "ERROR DE SEGURIDAD: Se encontraron " + matchingRows.length + " coincidencias para '" + searchValue + "' en las filas " + matchingRows.join(", ") + ". No se realizo ninguna eliminacion por ambiguedad. Proporcione una clave unica."
    };
  }

  // Si no encuentra coincidencias, no modificar nada
  if (matchingRows.length === 0) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "No se encontro ningun registro con el valor '" + searchValue + "' en la columna " + searchColIndex + " de la hoja '" + sheetName + "'."
    };
  }

  // Si encuentra exactamente 1 coincidencia, eliminar unicamente esa fila
  var targetRow = matchingRows[0];
  
  // Verificacion adicional de seguridad contra filas 1 y 2
  if (targetRow < 3) {
    return {
      success: false,
      sheetName: sheetName,
      rowDeleted: null,
      searchValue: searchValue,
      message: "ERROR DE SEGURIDAD: Intento bloqueado de modificar filas de banner/encabezado (Fila " + targetRow + ")."
    };
  }

  sheet.deleteRow(targetRow);

  return {
    success: true,
    sheetName: sheetName,
    rowDeleted: targetRow,
    searchValue: searchValue,
    message: "Registro eliminado con exito en la fila " + targetRow + " de la hoja '" + sheetName + "'."
  };
}

/**
 * Consulta unificada por DOCUMENTO en todas las hojas relevantes para consolidar el Perfil del Cliente.
 */
function searchClientByDocument(docNumber) {
  if (!docNumber) return { error: "Documento vacio" };
  var docClean = String(docNumber).trim();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  var result = {
    documento: docClean,
    preventas: [],
    actas: [],
    matriculas: [],
    revisiones: [],
    referencias: [],
    repuestos_solicitados: []
  };
  
  // 1. Preventas (Cedula en Col L o O - Indice 11/14, fila inicio 3)
  var pSheet = ss.getSheetByName("PREVENTAS");
  if (pSheet && pSheet.getLastRow() >= 3) {
    var pData = pSheet.getRange(3, 1, pSheet.getLastRow() - 2, pSheet.getLastColumn()).getValues();
    pData.forEach(function(r) {
      if (String(r[11] || r[14] || "").trim() === docClean) result.preventas.push(r);
    });
  }
  
  // 2. Actas (Documento en Col E - Indice 4, fila inicio 3)
  var aSheet = ss.getSheetByName("DATOS ACTAS");
  if (aSheet && aSheet.getLastRow() >= 3) {
    var aData = aSheet.getRange(3, 1, aSheet.getLastRow() - 2, aSheet.getLastColumn()).getValues();
    aData.forEach(function(r) {
      if (String(r[4] || "").trim() === docClean) result.actas.push(r);
    });
  }

  // 3. Matriculas (Documento en Col F - Indice 5, fila inicio 3)
  var mSheet = ss.getSheetByName("MATRICULAS PARA TRANSITO");
  if (mSheet && mSheet.getLastRow() >= 3) {
    var mData = mSheet.getRange(3, 1, mSheet.getLastRow() - 2, mSheet.getLastColumn()).getValues();
    mData.forEach(function(r) {
      if (String(r[5] || "").trim() === docClean) result.matriculas.push(r);
    });
  }

  // 4. Revisiones (Cedula en Col I - Indice 8, fila inicio 3)
  var rSheet = ss.getSheetByName("REVISIONES");
  if (rSheet && rSheet.getLastRow() >= 3) {
    var rData = rSheet.getRange(3, 1, rSheet.getLastRow() - 2, rSheet.getLastColumn()).getValues();
    rData.forEach(function(r) {
      if (String(r[8] || "").trim() === docClean) result.revisiones.push(r);
    });
  }
  
  return result;
}
`;
}

function getErpHtml() {
  return `<!-- ERP HTML - Interfaz de Apps Script -->
<!DOCTYPE html>
<html>
  <head>
    <base target="_top">
    <title>Mundo Motos ERP</title>
    <!-- Tailwind CSS desde CDN para Apps Script -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      body {
        font-family: 'Inter', sans-serif;
      }
    </style>
  </head>
  <body class="bg-slate-50 text-slate-800">
    <div id="app" class="p-8">
      <h1 class="text-2xl font-bold mb-4">ERP Concesionario Mundo Motos</h1>
      <p class="mb-4">Este HTML se integra con el backend Google Apps Script. En su entorno de desarrollo local, interactúa con el simulador de base de datos persistente local en tiempo real.</p>
      <!-- El frontend reactivo se renderiza aquí -->
    </div>
  </body>
</html>`;
}

// Vite middleware setup or production static files serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
