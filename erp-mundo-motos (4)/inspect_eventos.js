import fetch from 'node-fetch';

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzZ-Nl4eOzFSDl6_HML7vRsIH08RSEMe1GlkjZb5CGqKKziQybip1Ty8FpelseYj0VY/exec";

async function inspectEventos() {
  const read = await fetch(`${APPS_SCRIPT_URL}?action=readAll`, { redirect: 'follow' });
  const json = await read.json();
  const db = json.data || json;
  console.log("EVENTOS content:", JSON.stringify(db["EVENTOS"], null, 2));
}

inspectEventos();
