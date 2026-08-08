import { DatabaseState, Usuario } from '../types';

export const DIRECT_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzZ-Nl4eOzFSDl6_HML7vRsIH08RSEMe1GlkjZb5CGqKKziQybip1Ty8FpelseYj0VY/exec";

export async function checkBackendStatus(): Promise<{ connected: boolean; recordsCount?: any }> {
  try {
    const res = await fetch('/api/sheets/status');
    if (res.ok) {
      const data = await res.json();
      return { connected: true, recordsCount: data.recordsCountBySheet };
    }
  } catch (err) {
    console.warn("Express server status endpoint unavailable, checking Apps Script directly...");
  }

  // Direct Apps Script ping fallback
  try {
    const directRes = await fetch(`${DIRECT_APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
    if (directRes.ok) {
      return { connected: true };
    }
  } catch (err) {
    console.error("Direct Apps Script ping failed:", err);
  }

  return { connected: false };
}

export async function fetchFullDatabase(sedeId: string = "mundo_motos"): Promise<DatabaseState> {
  try {
    const res = await fetch(`/api/db?sede=${encodeURIComponent(sedeId)}`, {
      headers: { "x-sede-id": sedeId }
    });
    if (res.ok) {
      const data = await res.json();
      return formatDatabaseState(data);
    }
  } catch (err) {
    console.warn("Failed fetching from Express backend /api/db, falling back to direct Apps Script readAll", err);
  }

  // Direct Apps Script Fallback
  try {
    const directRes = await fetch(`${DIRECT_APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
    if (directRes.ok) {
      const rawJson = await directRes.json();
      const sheetsData = rawJson.data || rawJson;
      return mapGoogleSheetsRawToDatabaseState(sheetsData);
    }
  } catch (err) {
    console.error("Critical: Direct Apps Script readAll failed:", err);
  }

  throw new Error("No fue posible conectar con el servidor de Google Sheets. Verifique su conexión e inténtelo nuevamente.");
}

export async function apiLogin(usuario: string, contrasena: string, sede: string): Promise<{ success: boolean; user?: Usuario; error?: string }> {
  let usuariosRows: any[] | null = null;

  // 1. Try fetching real-time USUARIOS directly from Google Apps Script Web App
  try {
    const directRes = await fetch(`${DIRECT_APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
    if (directRes.ok) {
      const rawJson = await directRes.json();
      const sheetsData = rawJson.data || rawJson;
      if (sheetsData && (sheetsData["USUARIOS"] || sheetsData.USUARIOS)) {
        usuariosRows = sheetsData["USUARIOS"] || sheetsData.USUARIOS;
      }
    }
  } catch (err) {
    console.warn("Direct Apps Script fetch failed during login, checking server proxy...", err);
  }

  // 2. Fallback to Express backend if direct fetch failed
  if (!usuariosRows) {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, contrasena, sede })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.user) delete data.user.contrasena;
        return { success: true, user: data.user };
      } else if (data.error) {
        return { success: false, error: data.error };
      }
    } catch (err: any) {
      console.warn("Server proxy login failed:", err);
    }
  }

  // 3. If Google Sheets / Apps Script is not reachable, REJECT access with required mandatory error
  if (!usuariosRows || !Array.isArray(usuariosRows)) {
    return {
      success: false,
      error: "NO SE PUDO VERIFICAR LA BASE DE USUARIOS. VERIFIQUE LA CONEXIÓN CON GOOGLE SHEETS."
    };
  }

  // 4. Filter header and title rows according to Google Sheets Universal Rule (Row 1 Title, Row 2 Headers, Row 3+ Data)
  const cleanRows = usuariosRows.filter((r: any[]) => {
    if (!r || r.length < 4) return false;
    const str0 = String(r[0] || "").toUpperCase();
    const str2 = String(r[2] || "").toUpperCase();
    const str3 = String(r[3] || "").toUpperCase();
    if (str0.includes("LISTA") || str0.includes("ID_USUARIO") || str2.includes("DOCUMENTO") || str3.includes("USUARIO")) {
      return false;
    }
    return true;
  });

  // 5. Find target user record by USUARIO (Col index 3)
  const userRow = cleanRows.find(
    (r: any[]) => String(r[3] || "").trim().toLowerCase() === usuario.trim().toLowerCase()
  );

  if (!userRow) {
    return { success: false, error: "Usuario o contraseña incorrectos" };
  }

  // 6. Compare password (Col index 4)
  const sheetPassword = String(userRow[4] || "").trim();
  if (sheetPassword !== contrasena.trim()) {
    return { success: false, error: "Usuario o contraseña incorrectos" };
  }

  // 7. Compare ESTADO (Col index 6)
  const rawEstado = String(userRow[6] || "").trim();
  const estadoUpper = rawEstado.toUpperCase();
  if (estadoUpper !== "ACTIVO" && estadoUpper !== "ACTIVE") {
    return {
      success: false,
      error: `La cuenta de usuario '${usuario}' se encuentra ${rawEstado || 'Inactiva'}. Acceso denegado.`
    };
  }

  // 8. Compare SEDE if user has restricted Sede (Col index 7)
  const userSede = String(userRow[7] || "").trim();
  if (userSede && sede) {
    const uSedeClean = userSede.toLowerCase();
    const reqSedeClean = sede.toLowerCase();
    if (!uSedeClean.includes(reqSedeClean) && !reqSedeClean.includes(uSedeClean) && uSedeClean !== "mundo motos" && uSedeClean !== "todas") {
      // Sede mismatch warning
      console.warn(`Usuario ${usuario} registrado en sede ${userSede}, ingresando a ${sede}`);
    }
  }

  // 9. Normalize Role
  const rawRol = String(userRow[5] || "Vendedor").trim().toUpperCase();
  let formattedRol: 'Administrador' | 'Vendedor' | 'Asesor' | 'Sala' = 'Vendedor';
  if (rawRol.includes("ADMIN")) formattedRol = 'Administrador';
  else if (rawRol.includes("ASESOR")) formattedRol = 'Asesor';
  else if (rawRol.includes("SALA")) formattedRol = 'Sala';
  else if (rawRol.includes("VENDEDOR")) formattedRol = 'Vendedor';

  const now = new Date();
  const nowStr = now.toISOString().replace("T", " ").substring(0, 19);
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0];

  // 10. Update Google Sheets ÚLTIMO_ACCESO (Col 11) and SESIÓN_ACTIVA = "Sí" (Col 13)
  const updateCols = [...userRow];
  while (updateCols.length < 15) updateCols.push("");
  updateCols[11] = nowStr;
  updateCols[13] = "Sí";
  apiUpdateRow("USUARIOS", 3, String(userRow[3]), updateCols, sede).catch(err =>
    console.warn("Error updating session state in USUARIOS sheet:", err)
  );

  // 11. Register login event in EVENTOS sheet
  const realName = String(userRow[1] || usuario).trim();
  const eventRow = [
    Date.now(),
    dateStr,
    timeStr,
    realName,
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
  apiAppendRow("EVENTOS", eventRow, sede).catch(err =>
    console.warn("Error appending login event to EVENTOS sheet:", err)
  );

  // 12. Return validated user object WITHOUT password property
  const userObj: Usuario = {
    id_usuario: typeof userRow[0] === 'number' ? userRow[0] : (parseInt(String(userRow[0]).replace(/[^0-9]/g, '')) || 1),
    nombre_completo: realName,
    documento: String(userRow[2] || ""),
    usuario: String(userRow[3] || usuario),
    rol: formattedRol,
    estado: 'Activo',
    sede: userSede || sede,
    celular: String(userRow[8] || ""),
    correo: String(userRow[9] || "")
  };

  return { success: true, user: userObj };
}

export async function apiLogout(
  username: string,
  sede: string,
  nombreCompleto?: string,
  rol?: string
): Promise<void> {
  try {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = now.toTimeString().split(" ")[0];

    // 1. Update SESIÓN_ACTIVA = "No" in USUARIOS sheet in Google Sheets
    const updateCols = new Array(15).fill(null);
    updateCols[13] = "No";
    apiUpdateRow("USUARIOS", 3, username, updateCols, sede).catch(err =>
      console.warn("Error updating logout session in USUARIOS sheet:", err)
    );

    // 2. Register logout event in EVENTOS sheet in Google Sheets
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
    apiAppendRow("EVENTOS", eventRow, sede).catch(err =>
      console.warn("Error appending logout event to EVENTOS sheet:", err)
    );

    // 3. Express server notification
    await fetch('/api/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, sede, nombreCompleto, rol })
    });
  } catch (err) {
    console.error("Logout API call error:", err);
  }
}

export async function apiAppendRow(sheetName: string, rowData: any[], sede: string): Promise<{ success: boolean; message?: string }> {
  try {
    // Attempt via Express proxy
    const res = await fetch('/api/sheets/append', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetName, rowData, sede })
    });
    if (res.ok) {
      const data = await res.json();
      return { success: true, message: data.note || "Registro guardado correctamente" };
    }
  } catch (err) {
    console.warn("Proxy appendRow failed, falling back to direct Apps Script POST");
  }

  // Direct Apps Script fallback
  try {
    const directRes = await fetch(DIRECT_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'appendRow',
        sheetName,
        rowData
      }),
      redirect: 'follow'
    });
    const directData = await directRes.json();
    return { success: directData.success !== false, message: directData.message || "Registro guardado en Google Sheets" };
  } catch (err: any) {
    return { success: false, message: "Error al escribir en Google Sheets: " + err.message };
  }
}

export async function apiUpdateRow(
  sheetName: string,
  searchColIndex: number,
  searchValue: string,
  updateData: any[],
  sede: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch('/api/sheets/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetName, searchColIndex, searchValue, updateData, sede })
    });
    if (res.ok) {
      const data = await res.json();
      return { success: true, message: data.note || "Registro actualizado correctamente" };
    }
  } catch (err) {
    console.warn("Proxy updateRow failed, falling back to direct Apps Script POST");
  }

  // Direct Apps Script fallback
  try {
    const directRes = await fetch(DIRECT_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'updateRow',
        sheetName,
        searchColIndex,
        searchValue,
        updateData
      }),
      redirect: 'follow'
    });
    const directData = await directRes.json();
    return { success: directData.success !== false, message: directData.message || "Registro actualizado en Google Sheets" };
  } catch (err: any) {
    return { success: false, message: "Error al actualizar en Google Sheets: " + err.message };
  }
}

export async function apiDeleteRow(
  sheetName: string,
  searchColIndex: number,
  searchValue: string,
  sede: string
): Promise<{ success: boolean; message: string }> {
  // Always invoke Apps Script delete logic directly or via server
  try {
    const directRes = await fetch(DIRECT_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'deleteRow',
        sheetName,
        searchColIndex,
        searchValue
      }),
      redirect: 'follow'
    });
    const directData = await directRes.json();
    return {
      success: directData.success === true,
      message: directData.message || (directData.success ? "Registro eliminado correctamente" : "No fue posible eliminar el registro.")
    };
  } catch (err: any) {
    return { success: false, message: "Error al procesar la eliminación: " + err.message };
  }
}

export async function apiSaveLocalDb(db: DatabaseState, sede: string): Promise<void> {
  try {
    await fetch(`/api/db/save?sede=${encodeURIComponent(sede)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db)
    });
  } catch (err) {
    console.error("Save local cache error:", err);
  }
}

function formatDatabaseState(raw: any): DatabaseState {
  return {
    usuarios: Array.isArray(raw.usuarios) ? raw.usuarios : [],
    motos_en_sala: Array.isArray(raw.motos_en_sala) ? raw.motos_en_sala : [],
    preventas: Array.isArray(raw.preventas) ? raw.preventas : [],
    actas: Array.isArray(raw.actas) ? raw.actas : [],
    recibos: Array.isArray(raw.recibos) ? raw.recibos : [],
    revisiones: Array.isArray(raw.revisiones) ? raw.revisiones : [],
    cortes_de_ventas: Array.isArray(raw.cortes_de_ventas) ? raw.cortes_de_ventas : [],
    salidas_externas: Array.isArray(raw.salidas_externas) ? raw.salidas_externas : [],
    llegada_de_repuestos: Array.isArray(raw.llegada_de_repuestos) ? raw.llegada_de_repuestos : [],
    salida_de_repuestos: Array.isArray(raw.salida_de_repuestos) ? raw.salida_de_repuestos : [],
    repuestos_solicitados: Array.isArray(raw.repuestos_solicitados) ? raw.repuestos_solicitados : [],
    referencias_estudios: Array.isArray(raw.referencias_estudios) ? raw.referencias_estudios : [],
    eventos: Array.isArray(raw.eventos) ? raw.eventos : [],
    matriculas: Array.isArray(raw.matriculas) ? raw.matriculas : [],
    comisiones: Array.isArray(raw.comisiones) ? raw.comisiones : [],
    letras: Array.isArray(raw.letras) ? raw.letras : [],
    devoluciones: Array.isArray(raw.devoluciones) ? raw.devoluciones : [],
    perfil_clientes: Array.isArray(raw.perfil_clientes) ? raw.perfil_clientes : [],
    movimientos_financieros: Array.isArray(raw.movimientos_financieros) ? raw.movimientos_financieros : [],
    gastos: Array.isArray(raw.gastos) ? raw.gastos : [],
    documentos_drive: Array.isArray(raw.documentos_drive) ? raw.documentos_drive : []
  };
}

function mapGoogleSheetsRawToDatabaseState(sheetsData: any): DatabaseState {
  const parseNum = (v: any) => {
    if (typeof v === "number") return v;
    if (!v) return 0;
    const n = parseFloat(String(v).replace(/[^0-9.-]/g, ""));
    return isNaN(n) ? 0 : n;
  };

  const db: DatabaseState = {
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
  };

  if (sheetsData["USUARIOS"]) {
    sheetsData["USUARIOS"].forEach((r: any[]) => {
      if (!r || r.length < 2) return;
      db.usuarios.push({
        id_usuario: parseNum(r[0]) || 1,
        nombre_completo: String(r[1] || ""),
        documento: String(r[2] || ""),
        usuario: String(r[3] || ""),
        contrasena: String(r[4] || "123456"),
        rol: (r[5] as any) || "Vendedor",
        estado: (r[6] as any) || "Activo",
        sede: String(r[7] || ""),
        celular: String(r[8] || ""),
        correo: String(r[9] || "")
      });
    });
  }

  // Similar parsing if raw sheets returned...
  return db;
}
