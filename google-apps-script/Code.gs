/**
 * Google Apps Script para gerenciar sugestões de presentes do Secret Santa
 * Planilha: secretsanta
 * Colunas:
 *   A: Timestamp (Data/Hora)
 *   B: Pessoa (person)
 *   C: Presente (gift)
 *   D: Detalhes (details)
 *   E: Link (link)
 *   F: ID único (id - gerado automaticamente, inclusive para linhas antigas do Google Forms)
 */

const SHEET_NAME = "secretsanta";

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || "list";
    if (action === "list") {
      return jsonResponse_({ ok: true, data: listSuggestions_() });
    }
    return jsonResponse_({ ok: false, error: "Ação GET desconhecida: " + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const payload = JSON.parse(rawBody);
    const action = payload.action;

    if (action === "list") {
      return jsonResponse_({ ok: true, data: listSuggestions_() });
    }

    if (action === "create") {
      const created = createSuggestion_(payload.suggestion || {});
      return jsonResponse_({ ok: true, data: created });
    }

    if (action === "update") {
      const updated = updateSuggestion_(payload.id, payload.suggestion || {});
      return jsonResponse_({ ok: true, data: updated });
    }

    if (action === "delete") {
      deleteSuggestion_(payload.id);
      return jsonResponse_({ ok: true });
    }

    return jsonResponse_({ ok: false, error: "Ação POST desconhecida: " + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["Carimbo de data/hora", "Pessoa", "Presente", "Detalhes", "Link", "ID"]);
  }
  // Garante o cabeçalho da coluna F (ID)
  if (sheet.getLastRow() >= 1) {
    const idHeader = sheet.getRange(1, 6).getValue();
    if (!idHeader) {
      sheet.getRange(1, 6).setValue("ID");
    }
  } else {
    sheet.appendRow(["Carimbo de data/hora", "Pessoa", "Presente", "Detalhes", "Link", "ID"]);
  }
  return sheet;
}

function listSuggestions_() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return [];
  }

  const range = sheet.getRange(2, 1, lastRow - 1, 6);
  const values = range.getValues();
  const suggestions = [];
  let idsUpdated = false;

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const person = String(row[1] || "").trim();
    const gift = String(row[2] || "").trim();

    if (!person && !gift) {
      continue;
    }

    let id = String(row[5] || "").trim();
    if (!id) {
      id = Utilities.getUuid();
      values[i][5] = id;
      idsUpdated = true;
    }

    const rawTimestamp = row[0];
    const timestamp =
      rawTimestamp instanceof Date
        ? rawTimestamp.toISOString()
        : String(rawTimestamp || "");

    const link = String(row[4] || "").trim();

    suggestions.push({
      id: id,
      timestamp: timestamp,
      person: person,
      gift: gift,
      details: String(row[3] || "").trim(),
      link: link || undefined,
    });
  }

  // Preenche automaticamente IDs nas linhas antigas vindas do Google Forms
  if (idsUpdated) {
    const idColumn = values.map(function (r) {
      return [r[5]];
    });
    sheet.getRange(2, 6, values.length, 1).setValues(idColumn);
  }

  return suggestions;
}

function createSuggestion_(input) {
  const person = String(input.person || "").trim();
  const gift = String(input.gift || "").trim();
  const details = String(input.details || "").trim();
  const link = String(input.link || "").trim();

  if (!person || !gift) {
    throw new Error("Os campos 'Pessoa' e 'Presente' são obrigatórios.");
  }

  const sheet = getSheet_();
  const id = Utilities.getUuid();
  const now = new Date();
  const timestamp = now.toISOString();

  sheet.appendRow([timestamp, person, gift, details, link, id]);

  return {
    id: id,
    timestamp: timestamp,
    person: person,
    gift: gift,
    details: details,
    link: link || undefined,
  };
}

function findRowIndexById_(sheet, targetId) {
  if (!targetId) {
    return -1;
  }
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return -1;
  }

  // Garante que todas as linhas existentes possuam ID antes de buscar
  listSuggestions_();

  const ids = sheet.getRange(2, 6, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || "").trim() === String(targetId).trim()) {
      return i + 2; // Linha 1 é cabeçalho
    }
  }
  return -1;
}

function updateSuggestion_(id, input) {
  const person = String(input.person || "").trim();
  const gift = String(input.gift || "").trim();
  const details = String(input.details || "").trim();
  const link = String(input.link || "").trim();

  if (!person || !gift) {
    throw new Error("Os campos 'Pessoa' e 'Presente' são obrigatórios.");
  }

  const sheet = getSheet_();
  const rowIndex = findRowIndexById_(sheet, id);
  if (rowIndex === -1) {
    throw new Error("Sugestão não encontrada para atualização.");
  }

  const existingTimestamp = sheet.getRange(rowIndex, 1).getValue();
  const timestamp =
    existingTimestamp instanceof Date
      ? existingTimestamp.toISOString()
      : String(existingTimestamp || new Date().toISOString());

  sheet
    .getRange(rowIndex, 2, 1, 5)
    .setValues([[person, gift, details, link, id]]);

  return {
    id: String(id),
    timestamp: timestamp,
    person: person,
    gift: gift,
    details: details,
    link: link || undefined,
  };
}

function deleteSuggestion_(id) {
  const sheet = getSheet_();
  const rowIndex = findRowIndexById_(sheet, id);
  if (rowIndex === -1) {
    throw new Error("Sugestão não encontrada para exclusão.");
  }
  sheet.deleteRow(rowIndex);
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
