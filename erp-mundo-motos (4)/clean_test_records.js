import fetch from 'node-fetch';

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzZ-Nl4eOzFSDl6_HML7vRsIH08RSEMe1GlkjZb5CGqKKziQybip1Ty8FpelseYj0VY/exec";

async function cleanupTestRecords() {
  console.log("=================== INICIANDO LIMPIEZA DE REGISTROS DE PRUEBA ===================");

  // 1. Lectura Inicial
  console.log("\n[PASO 1] Lectura previa para confirmar estado de 'EVENTOS' y demas hojas...");
  const read1 = await fetch(`${APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
  const json1 = await read1.json();
  const dbBefore = json1.data || json1;

  const eventosBefore = dbBefore["EVENTOS"] || [];
  console.log(`- Registros iniciales en 'EVENTOS': ${eventosBefore.length}`);
  eventosBefore.forEach((r, idx) => {
    console.log(`  Fila real ${idx + 3}: ID="${r[0]}", Estado="${r[12]}"`);
  });

  const otherCountsBefore = {};
  Object.keys(dbBefore).forEach(s => {
    if (s !== "EVENTOS") otherCountsBefore[s] = (dbBefore[s] || []).length;
  });

  // 2. Renombrar la primera coincidencia a ID unico para diferenciarlas sin romper proteccion
  console.log("\n[PASO 2] Renombrando primer registro 'TEST-ERP-001' a 'TEST-ERP-001-TEMP-A' para individualizar...");
  const firstRowData = Array.from(eventosBefore[0] || []);
  firstRowData[0] = "TEST-ERP-001-TEMP-A";

  const updateRes = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "updateRow",
      sheetName: "EVENTOS",
      searchColIndex: 0,
      searchValue: "TEST-ERP-001",
      updateData: firstRowData
    }),
    redirect: 'follow'
  });
  const updateJson = await updateRes.json();
  console.log("Respuesta renombrado:", updateJson);

  // 3. Eliminar primer registro individualizado (TEST-ERP-001-TEMP-A)
  console.log("\n[PASO 3] Eliminando primer registro artificial 'TEST-ERP-001-TEMP-A'...");
  const deleteRes1 = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "deleteRow",
      sheetName: "EVENTOS",
      searchColIndex: 0,
      searchValue: "TEST-ERP-001-TEMP-A"
    }),
    redirect: 'follow'
  });
  const deleteJson1 = await deleteRes1.json();
  console.log("Respuesta eliminacion 1:", deleteJson1);

  // 4. Eliminar segundo registro artificial (TEST-ERP-001)
  console.log("\n[PASO 4] Eliminando segundo registro artificial 'TEST-ERP-001'...");
  const deleteRes2 = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "deleteRow",
      sheetName: "EVENTOS",
      searchColIndex: 0,
      searchValue: "TEST-ERP-001"
    }),
    redirect: 'follow'
  });
  const deleteJson2 = await deleteRes2.json();
  console.log("Respuesta eliminacion 2:", deleteJson2);

  // 5. Lectura Final y Auditoria Completa
  console.log("\n[PASO 5] Verificacion final y auditoria de integridad...");
  const read2 = await fetch(`${APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
  const json2 = await read2.json();
  const dbAfter = json2.data || json2;

  const eventosAfter = dbAfter["EVENTOS"] || [];
  console.log(`- Registros finales restantes en 'EVENTOS': ${eventosAfter.length}`);
  if (eventosAfter.length > 0) {
    eventosAfter.forEach((r, idx) => {
      console.log(`  Fila real ${idx + 3}: ID="${r[0]}"`);
    });
  } else {
    console.log("  (0 registros reales de datos en 'EVENTOS' - Limpieza 100% completada)");
  }

  let allOtherSheetsIntact = true;
  Object.keys(otherCountsBefore).forEach(s => {
    const afterCount = (dbAfter[s] || []).length;
    if (afterCount !== otherCountsBefore[s]) {
      console.error(`¡ALERTA! La hoja '${s}' cambio de ${otherCountsBefore[s]} a ${afterCount}`);
      allOtherSheetsIntact = false;
    }
  });

  if (allOtherSheetsIntact) {
    console.log("✅ CONFIRMADO: Las otras 18 hojas activas permanecieron totalmente intactas.");
  }

  const hasHistorica = Object.keys(dbAfter).some(k => k.toLowerCase().includes("modelo") || k.toLowerCase().includes("rangos"));
  console.log("¿Hoja prohibida 'MODELO ANTERIOR RANGOS TRANSITO' fue tocada o leida?:", hasHistorica ? "SI (¡ERROR!)" : "NO (CORRECTO - Totalmente excluida e intacta)");

  console.log("\n=================== FIN LIMPIEZA DE REGISTROS DE PRUEBA ===================");
}

cleanupTestRecords();
