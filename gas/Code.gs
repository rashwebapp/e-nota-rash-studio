/**
 * E-NOTA by RASH Studio - Backend Google Apps Script (REST API)
 * Mendukung Auto-Setup Folder Google Drive & Google Sheets otomatis
 * (bisa dijalankan baik dari script.google.com standalone maupun terikat ke Sheets),
 * dengan isolasi data per toko menggunakan `storeId`.
 */

const APP_FOLDER_NAME = 'E-NOTA by RASH Studio';
const APP_SPREADSHEET_NAME = 'Database E-NOTA by RASH Studio';
const PROP_SPREADSHEET_ID = 'ENOTA_SPREADSHEET_ID';
const PROP_FOLDER_ID = 'ENOTA_FOLDER_ID';
const ADMIN_PIN = '9999';

const SHEET_NAMES = {
  LICENSE: 'Lisensi_Toko',
  PROFILE: 'Profil_Toko',
  PRODUCTS: 'Produk',
  CUSTOMERS: 'Pelanggan',
  CONSIGNMENT_PLACES: 'Tempat_Penitipan',
  TRANSACTIONS: 'Transaksi_Nota'
};

const SHEET_HEADERS = {
  [SHEET_NAMES.LICENSE]: [
    'store_id',
    'nama_toko',
    'pemilik',
    'whatsapp',
    'paket',
    'status',
    'catatan',
    'created_at',
    'last_seen_at'
  ],
  [SHEET_NAMES.PROFILE]: [
    'store_id',
    'store_name',
    'store_subtitle',
    'theme_id',
    'account_holder',
    'payments_json',
    'closing_message',
    'updated_at'
  ],
  [SHEET_NAMES.PRODUCTS]: [
    'store_id',
    'product_id',
    'name',
    'prices_json',
    'category',
    'updated_at'
  ],
  [SHEET_NAMES.CUSTOMERS]: [
    'store_id',
    'customer_name',
    'created_at'
  ],
  [SHEET_NAMES.CONSIGNMENT_PLACES]: [
    'store_id',
    'place_name',
    'updated_at'
  ],
  [SHEET_NAMES.TRANSACTIONS]: [
    'timestamp',
    'store_id',
    'receipt_id',
    'receipt_date',
    'customer_name',
    'items_json',
    'total',
    'paid_amount',
    'remaining',
    'status',
    'source_action',
    'receipt_type',
    'consignment_place'
  ]
};

/**
 * Mengambil atau membuat Folder Google Drive & Spreadsheet secara otomatis.
 * Aman untuk proyek standalone (script.google.com) maupun container-bound.
 */
function getOrCreateDatabaseSpreadsheet_() {
  // 1. Jika skrip terikat langsung ke sebuah Google Sheets, gunakan itu
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (ignore) {}

  const props = PropertiesService.getScriptProperties();
  const savedSsId = props.getProperty(PROP_SPREADSHEET_ID);

  // 2. Jika ID Spreadsheet sudah tersimpan di Script Properties, buka langsung
  if (savedSsId) {
    try {
      const existingSs = SpreadsheetApp.openById(savedSsId);
      if (existingSs) return existingSs;
    } catch (ignore) {
      // Jika file terhapus/tidak dapat diakses, lanjut buat ulang
    }
  }

  // 3. Cari atau buat folder khusus di Google Drive
  let folder = null;
  const savedFolderId = props.getProperty(PROP_FOLDER_ID);
  if (savedFolderId) {
    try {
      folder = DriveApp.getFolderById(savedFolderId);
    } catch (ignore) {
      folder = null;
    }
  }
  if (!folder) {
    const folders = DriveApp.getFoldersByName(APP_FOLDER_NAME);
    folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(APP_FOLDER_NAME);
    props.setProperty(PROP_FOLDER_ID, folder.getId());
  }

  // 4. Cek apakah sudah ada Spreadsheet bernama APP_SPREADSHEET_NAME di dalam folder
  const existingFiles = folder.getFilesByName(APP_SPREADSHEET_NAME);
  if (existingFiles.hasNext()) {
    const file = existingFiles.next();
    const ss = SpreadsheetApp.openById(file.getId());
    props.setProperty(PROP_SPREADSHEET_ID, ss.getId());
    return ss;
  }

  // 5. Buat Spreadsheet baru dan pindahkan ke folder Google Drive
  const newSs = SpreadsheetApp.create(APP_SPREADSHEET_NAME);
  const ssFile = DriveApp.getFileById(newSs.getId());
  ssFile.moveTo(folder);
  props.setProperty(PROP_SPREADSHEET_ID, newSs.getId());

  return newSs;
}

/**
 * Menyiapkan Folder Drive, Google Spreadsheet, dan seluruh tab beserta header secara otomatis.
 * Klik "Jalankan (Run)" pada fungsi ini di editor Apps Script untuk tes auto-setup.
 */
function setupDatabase() {
  const ss = getOrCreateDatabaseSpreadsheet_();
  Object.keys(SHEET_HEADERS).forEach((sheetName) => {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      const headers = SHEET_HEADERS[sheetName];
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#0284c7')
        .setFontColor('#ffffff');
      sheet.setFrozenRows(1);
      if (sheetName === SHEET_NAMES.LICENSE) {
        sheet.appendRow([
          'ENOTA-DEMO01',
          'Toko Demo RASH',
          'RASH Studio',
          '085174273313',
          'SaaS 29rb',
          'AKTIF',
          'Contoh baris lisensi aktif. Duplikat baris ini untuk pembeli baru.',
          new Date().toISOString(),
          ''
        ]);
      }
    } else if ((sheetName === SHEET_NAMES.TRANSACTIONS || sheetName === SHEET_NAMES.LICENSE) && sheet.getLastColumn() < SHEET_HEADERS[sheetName].length) {
      const headers = SHEET_HEADERS[sheetName];
      const startCol = sheet.getLastColumn() + 1;
      const missingHeaders = headers.slice(startCol - 1);
      if (missingHeaders.length > 0) {
        sheet.getRange(1, startCol, 1, missingHeaders.length)
          .setValues([missingHeaders])
          .setFontWeight('bold')
          .setBackground('#0284c7')
          .setFontColor('#ffffff');
      }
    }
  });

  // Hapus sheet default kosong ("Sheet1" / "Lembar1") jika seluruh tab E-NOTA sudah terbuat
  const defaultSheetNames = ['Sheet1', 'Lembar1'];
  defaultSheetNames.forEach((defName) => {
    const defSheet = ss.getSheetByName(defName);
    if (defSheet && ss.getSheets().length > 1 && defSheet.getLastRow() === 0) {
      try {
        ss.deleteSheet(defSheet);
      } catch (ignore) {}
    }
  });

  const folderId = PropertiesService.getScriptProperties().getProperty(PROP_FOLDER_ID) || '';
  Logger.log('Setup Selesai!');
  Logger.log('URL Spreadsheet: ' + ss.getUrl());
  if (folderId) {
    Logger.log('URL Folder Drive: https://drive.google.com/drive/folders/' + folderId);
  }
  return ss;
}

function getOrCreateSheet_(sheetName) {
  const ss = getOrCreateDatabaseSpreadsheet_();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() === 0) {
    setupDatabase();
    sheet = ss.getSheetByName(sheetName);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeStoreId_(storeId) {
  const clean = String(storeId || '').trim().toUpperCase();
  return clean || 'DEFAULT-STORE';
}

function collectStoreStats_() {
  const stats = {};
  const ensure = (sid) => {
    const k = String(sid || '').trim().toUpperCase();
    if (!k) return null;
    if (!stats[k]) {
      stats[k] = { trxCount: 0, trxTotal: 0, consignCount: 0, productCount: 0, customerCount: 0, lastTrxAt: '' };
    }
    return stats[k];
  };

  const trxSheet = getOrCreateSheet_(SHEET_NAMES.TRANSACTIONS);
  if (trxSheet.getLastRow() > 1) {
    const colCount = Math.max(7, Math.min(12, trxSheet.getLastColumn()));
    const rows = trxSheet.getRange(2, 1, trxSheet.getLastRow() - 1, colCount).getValues();
    for (let i = 0; i < rows.length; i++) {
      const st = ensure(rows[i][1]);
      if (!st) continue;
      st.trxCount++;
      st.trxTotal += Number(rows[i][6] || 0);
      if (colCount >= 12 && String(rows[i][11] || '').toLowerCase() === 'konsinyasi') {
        st.consignCount++;
      }
      const ts = String(rows[i][0] || '');
      if (ts && (!st.lastTrxAt || ts > st.lastTrxAt)) st.lastTrxAt = ts;
    }
  }

  const prodSheet = getOrCreateSheet_(SHEET_NAMES.PRODUCTS);
  if (prodSheet.getLastRow() > 1) {
    const rows = prodSheet.getRange(2, 1, prodSheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) {
      const st = ensure(rows[i][0]);
      if (st) st.productCount++;
    }
  }

  const custSheet = getOrCreateSheet_(SHEET_NAMES.CUSTOMERS);
  if (custSheet.getLastRow() > 1) {
    const rows = custSheet.getRange(2, 1, custSheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) {
      const st = ensure(rows[i][0]);
      if (st) st.customerCount++;
    }
  }

  const placeSheet = getOrCreateSheet_(SHEET_NAMES.CONSIGNMENT_PLACES);
  if (placeSheet.getLastRow() > 1) {
    const rows = placeSheet.getRange(2, 1, placeSheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) {
      const st = ensure(rows[i][0]);
      if (st) st.customerCount++;
    }
  }

  return stats;
}

function listLicenses_() {
  const sheet = getOrCreateSheet_(SHEET_NAMES.LICENSE);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const colCount = Math.max(8, Math.min(9, sheet.getLastColumn()));
  const rows = sheet.getRange(2, 1, lastRow - 1, colCount).getValues();
  const statsMap = collectStoreStats_();
  const list = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const sid = String(rows[i][0] || '').trim().toUpperCase();
    if (!sid) continue;
    const st = statsMap[sid] || { trxCount: 0, trxTotal: 0, consignCount: 0, productCount: 0, customerCount: 0, lastTrxAt: '' };
    const lastSeenSheet = colCount >= 9 ? String(rows[i][8] || '') : '';
    const lastSeenAt = (lastSeenSheet && st.lastTrxAt)
      ? (lastSeenSheet > st.lastTrxAt ? lastSeenSheet : st.lastTrxAt)
      : (lastSeenSheet || st.lastTrxAt || '');
    list.push({
      storeId: sid,
      storeName: String(rows[i][1] || ''),
      ownerName: String(rows[i][2] || ''),
      whatsapp: String(rows[i][3] || ''),
      paket: String(rows[i][4] || 'SaaS 29rb'),
      status: String(rows[i][5] || 'AKTIF').trim().toUpperCase(),
      notes: String(rows[i][6] || ''),
      createdAt: String(rows[i][7] || ''),
      lastSeenAt: lastSeenAt,
      stats: st
    });
  }
  return list;
}

function upsertLicense_(payload) {
  const sheet = getOrCreateSheet_(SHEET_NAMES.LICENSE);
  const sid = sanitizeStoreId_(payload.targetStoreId || payload.storeId);
  const storeName = String(payload.storeName || 'Toko Baru').trim();
  const ownerName = String(payload.ownerName || '').trim();
  const whatsapp = String(payload.whatsapp || '').trim();
  const paket = String(payload.paket || 'SaaS 29rb').trim();
  const status = String(payload.status || 'AKTIF').trim().toUpperCase();
  const notes = String(payload.notes || 'Dibuat via Panel Kelola SaaS').trim();
  const nowIso = new Date().toISOString();

  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim().toUpperCase() === sid) {
        sheet.getRange(i + 2, 1, 1, 8).setValues([[sid, storeName, ownerName, whatsapp, paket, status, notes, nowIso]]);
        return { updated: true, storeId: sid, status: status };
      }
    }
  }

  sheet.appendRow([sid, storeName, ownerName, whatsapp, paket, status, notes, nowIso]);
  return { inserted: true, storeId: sid, status: status };
}

function toggleLicenseStatus_(targetStoreId, nextStatus) {
  const sheet = getOrCreateSheet_(SHEET_NAMES.LICENSE);
  const sid = sanitizeStoreId_(targetStoreId);
  const status = String(nextStatus || 'AKTIF').trim().toUpperCase();
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim().toUpperCase() === sid) {
        sheet.getRange(i + 2, 6).setValue(status);
        return { updated: true, storeId: sid, status: status };
      }
    }
  }
  return { updated: false, storeId: sid };
}

function checkLicense_(storeId, touchLastSeen) {
  const sheet = getOrCreateSheet_(SHEET_NAMES.LICENSE);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { licensed: false, status: 'BELUM_TERDAFTAR', storeName: '', ownerName: '' };
  }
  const target = sanitizeStoreId_(storeId);
  const rows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  for (let i = 0; i < rows.length; i++) {
    const rowStoreId = String(rows[i][0] || '').trim().toUpperCase();
    if (rowStoreId === target) {
      const statusVal = String(rows[i][5] || '').trim().toUpperCase();
      const licensed = statusVal === 'AKTIF';
      if (touchLastSeen && licensed) {
        try {
          sheet.getRange(i + 2, 9).setValue(new Date().toISOString());
        } catch (ignore) {}
      }
      return {
        licensed: licensed,
        status: statusVal || 'NONAKTIF',
        storeName: String(rows[i][1] || ''),
        ownerName: String(rows[i][2] || '')
      };
    }
  }
  return { licensed: false, status: 'BELUM_TERDAFTAR', storeName: '', ownerName: '' };
}

/**
 * Endpoint GET:
 * - ?action=ping&storeId=... -> Cek koneksi & status lisensi SaaS
 * - ?action=check_license&storeId=... -> Cek lisensi Store ID
 * - ?action=pull&storeId=... -> Ambil profil, produk, pelanggan, t4 penitipan & riwayat nota
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || 'ping').trim();
    const storeId = sanitizeStoreId_(params.storeId);

    if (action === 'ping' || action === 'check_license') {
      setupDatabase();
      const lic = checkLicense_(storeId, action === 'check_license');
      return jsonResponse_({
        ok: true,
        status: 'connected',
        app: 'E-NOTA by RASH Studio',
        storeId: storeId,
        licensed: lic.licensed,
        licenseStatus: lic.status,
        storeName: lic.storeName,
        ownerName: lic.ownerName,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      const lic = checkLicense_(storeId);
      if (!lic.licensed) {
        return jsonResponse_({
          ok: false,
          error: 'LISENSI_TIDAK_AKTIF',
          licenseStatus: lic.status,
          message: 'Store ID "' + storeId + '" belum aktif di Lisensi_Toko. Hubungi admin RASH Studio (WA 085174273313).'
        });
      }
      const data = pullStoreData_(storeId);
      return jsonResponse_({
        ok: true,
        action: 'pull',
        storeId: storeId,
        licensed: true,
        licenseStatus: lic.status,
        data: data,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'admin_list_licenses') {
      const pin = String(params.pin || '').trim();
      if (pin !== ADMIN_PIN) {
        return jsonResponse_({ ok: false, error: 'PIN_SALAH', message: 'PIN Admin tidak valid.' });
      }
      return jsonResponse_({
        ok: true,
        licenses: listLicenses_(),
        serverTime: new Date().toISOString()
      });
    }

    return jsonResponse_({
      ok: false,
      error: 'Action GET tidak dikenali: ' + action
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * Endpoint POST:
 * Menerima payload JSON dengan Content-Type text/plain;charset=utf-8
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const action = String(body.action || '').trim();
    const storeId = sanitizeStoreId_(body.storeId);
    const payload = body.payload || {};

    if (!action) {
      return jsonResponse_({ ok: false, error: 'Parameter action wajib diisi.' });
    }

    if (action === 'admin_upsert_license') {
      if (String(payload.pin || '').trim() !== ADMIN_PIN) {
        return jsonResponse_({ ok: false, error: 'PIN_SALAH', message: 'PIN Admin tidak valid.' });
      }
      const res = upsertLicense_(payload);
      return jsonResponse_({ ok: true, action: action, result: res, serverTime: new Date().toISOString() });
    }

    if (action === 'admin_toggle_license') {
      if (String(payload.pin || '').trim() !== ADMIN_PIN) {
        return jsonResponse_({ ok: false, error: 'PIN_SALAH', message: 'PIN Admin tidak valid.' });
      }
      const res = toggleLicenseStatus_(payload.targetStoreId, payload.nextStatus);
      return jsonResponse_({ ok: true, action: action, result: res, serverTime: new Date().toISOString() });
    }

    const lic = checkLicense_(storeId, true);
    if (!lic.licensed) {
      return jsonResponse_({
        ok: false,
        error: 'LISENSI_TIDAK_AKTIF',
        licenseStatus: lic.status,
        message: 'Store ID "' + storeId + '" belum aktif di Lisensi_Toko. Hubungi admin RASH Studio (WA 085174273313).'
      });
    }

    let result = {};
    switch (action) {
      case 'save_transaction':
        result = saveTransaction_(storeId, payload);
        break;
      case 'sync_customer':
        result = syncCustomer_(storeId, payload);
        break;
      case 'sync_consignment_place':
        result = syncConsignmentPlace_(storeId, payload);
        break;
      case 'sync_presets':
        result = syncPresets_(storeId, payload);
        break;
      case 'sync_store_profile':
        result = syncStoreProfile_(storeId, payload);
        break;
      case 'sync_all':
        result = syncAll_(storeId, payload);
        break;
      default:
        return jsonResponse_({ ok: false, error: 'Action POST tidak dikenali: ' + action });
    }

    return jsonResponse_({
      ok: true,
      action: action,
      storeId: storeId,
      result: result,
      serverTime: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}

function saveTransaction_(storeId, payload) {
  const sheet = getOrCreateSheet_(SHEET_NAMES.TRANSACTIONS);
  const receiptId = String(payload.receiptId || ('TRX-' + Date.now()));
  const receiptType = String(payload.receiptType || 'biasa');
  const consignmentPlace = String(payload.consignmentPlace || (receiptType === 'konsinyasi' ? payload.customerStr : '') || '').trim();
  const lastRow = sheet.getLastRow();

  const row = [
    new Date().toISOString(),
    storeId,
    receiptId,
    String(payload.dateStr || ''),
    String(payload.customerStr || '-'),
    JSON.stringify(Array.isArray(payload.items) ? payload.items : []),
    Number(payload.subtotal || 0),
    Number(payload.paidAmount || 0),
    Number(payload.remaining || 0),
    String(payload.status || ''),
    String(payload.sourceAction || 'manual'),
    receiptType,
    consignmentPlace
  ];

  const syncParty = function() {
    if (receiptType === 'konsinyasi') {
      if (consignmentPlace && consignmentPlace !== '-') {
        syncConsignmentPlace_(storeId, { placeName: consignmentPlace });
      }
    } else if (payload.customerStr && payload.customerStr !== '-') {
      syncCustomer_(storeId, { customerName: payload.customerStr });
    }
  };

  if (lastRow > 1) {
    const existingKeys = sheet.getRange(2, 2, lastRow - 1, 2).getValues();
    for (let i = 0; i < existingKeys.length; i++) {
      if (String(existingKeys[i][0]) === storeId && String(existingKeys[i][1]) === receiptId) {
        sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
        syncParty();
        return { updated: true, receiptId: receiptId };
      }
    }
  }

  sheet.appendRow(row);
  syncParty();

  return { saved: true, receiptId: receiptId };
}

function syncConsignmentPlace_(storeId, payload) {
  const name = String(payload.placeName || '').trim();
  if (!name || name === '-' || name.length < 2) {
    return { skipped: true, reason: 'invalid_place_name' };
  }

  const sheet = getOrCreateSheet_(SHEET_NAMES.CONSIGNMENT_PLACES);
  const lastRow = sheet.getLastRow();
  const targetLower = name.toLowerCase();

  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId && String(rows[i][1]).trim().toLowerCase() === targetLower) {
        return { skipped: true, reason: 'already_exists', placeName: name };
      }
    }
  }

  sheet.appendRow([storeId, name, new Date().toISOString()]);
  return { saved: true, placeName: name };
}

function syncCustomer_(storeId, payload) {
  const name = String(payload.customerName || '').trim();
  if (!name || name === '-' || name.length < 2) {
    return { skipped: true, reason: 'invalid_name' };
  }

  const sheet = getOrCreateSheet_(SHEET_NAMES.CUSTOMERS);
  const lastRow = sheet.getLastRow();
  const targetLower = name.toLowerCase();

  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId && String(rows[i][1]).trim().toLowerCase() === targetLower) {
        return { skipped: true, reason: 'already_exists', customerName: name };
      }
    }
  }

  sheet.appendRow([storeId, name, new Date().toISOString()]);
  return { saved: true, customerName: name };
}

function syncStoreProfile_(storeId, payload) {
  const sheet = getOrCreateSheet_(SHEET_NAMES.PROFILE);
  const lastRow = sheet.getLastRow();
  const rowData = [
    storeId,
    String(payload.storeName || ''),
    String(payload.storeSubtitle || ''),
    String(payload.themeId || 'sky'),
    String(payload.accountHolder || ''),
    JSON.stringify(Array.isArray(payload.payments) ? payload.payments : []),
    String(payload.closingMessage || ''),
    new Date().toISOString()
  ];

  if (lastRow > 1) {
    const storeIds = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < storeIds.length; i++) {
      if (String(storeIds[i][0]) === storeId) {
        sheet.getRange(i + 2, 1, 1, rowData.length).setValues([rowData]);
        return { updated: true };
      }
    }
  }

  sheet.appendRow(rowData);
  return { inserted: true };
}

function syncPresets_(storeId, payload) {
  const presets = Array.isArray(payload.presets) ? payload.presets : [];
  const sheet = getOrCreateSheet_(SHEET_NAMES.PRODUCTS);
  const lastRow = sheet.getLastRow();
  const otherStoreRows = [];

  if (lastRow > 1) {
    const allRows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    for (let i = 0; i < allRows.length; i++) {
      if (String(allRows[i][0]) !== storeId) {
        otherStoreRows.push(allRows[i]);
      }
    }
  }

  const nowIso = new Date().toISOString();
  const currentStoreRows = presets.map((p, idx) => [
    storeId,
    String(p.id || ('p_' + idx)),
    String(p.name || ''),
    JSON.stringify(Array.isArray(p.prices) ? p.prices : []),
    String(p.category || 'lainnya'),
    nowIso
  ]);

  const mergedRows = otherStoreRows.concat(currentStoreRows);
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 6).clearContent();
  }
  if (mergedRows.length > 0) {
    sheet.getRange(2, 1, mergedRows.length, 6).setValues(mergedRows);
  }

  return { count: currentStoreRows.length };
}

function syncAll_(storeId, payload) {
  const results = {};
  if (payload.profile) {
    results.profile = syncStoreProfile_(storeId, payload.profile);
  }
  if (Array.isArray(payload.presets)) {
    results.presets = syncPresets_(storeId, { presets: payload.presets });
  }
  if (Array.isArray(payload.customers)) {
    let added = 0;
    payload.customers.forEach((custName) => {
      const res = syncCustomer_(storeId, { customerName: custName });
      if (res && res.saved) added++;
    });
    results.customersAdded = added;
  }
  if (Array.isArray(payload.consignmentPlaces)) {
    let placesAdded = 0;
    payload.consignmentPlaces.forEach((placeName) => {
      const res = syncConsignmentPlace_(storeId, { placeName: placeName });
      if (res && res.saved) placesAdded++;
    });
    results.consignmentPlacesAdded = placesAdded;
  }
  return results;
}

function pullStoreData_(storeId) {
  const profileSheet = getOrCreateSheet_(SHEET_NAMES.PROFILE);
  const productSheet = getOrCreateSheet_(SHEET_NAMES.PRODUCTS);
  const customerSheet = getOrCreateSheet_(SHEET_NAMES.CUSTOMERS);
  const placeSheet = getOrCreateSheet_(SHEET_NAMES.CONSIGNMENT_PLACES);
  const trxSheet = getOrCreateSheet_(SHEET_NAMES.TRANSACTIONS);

  let profile = null;
  if (profileSheet.getLastRow() > 1) {
    const rows = profileSheet.getRange(2, 1, profileSheet.getLastRow() - 1, 8).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId) {
        let payments = [];
        try {
          payments = JSON.parse(rows[i][5] || '[]');
        } catch (e) {}
        profile = {
          storeId: storeId,
          storeName: String(rows[i][1] || ''),
          storeSubtitle: String(rows[i][2] || ''),
          themeId: String(rows[i][3] || 'sky'),
          accountHolder: String(rows[i][4] || ''),
          payments: Array.isArray(payments) ? payments : [],
          closingMessage: String(rows[i][6] || '')
        };
        break;
      }
    }
  }

  const presets = [];
  if (productSheet.getLastRow() > 1) {
    const rows = productSheet.getRange(2, 1, productSheet.getLastRow() - 1, 6).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId) {
        let prices = [];
        try {
          prices = JSON.parse(rows[i][3] || '[]');
        } catch (e) {}
        presets.push({
          id: String(rows[i][1] || ('p_' + i)),
          name: String(rows[i][2] || ''),
          prices: Array.isArray(prices) ? prices : [],
          category: String(rows[i][4] || 'lainnya')
        });
      }
    }
  }

  const customers = [];
  if (customerSheet.getLastRow() > 1) {
    const rows = customerSheet.getRange(2, 1, customerSheet.getLastRow() - 1, 3).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId) {
        const name = String(rows[i][1] || '').trim();
        if (name) customers.push(name);
      }
    }
  }

  const consignmentPlaces = [];
  if (placeSheet.getLastRow() > 1) {
    const rows = placeSheet.getRange(2, 1, placeSheet.getLastRow() - 1, 3).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === storeId) {
        const name = String(rows[i][1] || '').trim();
        if (name) consignmentPlaces.push(name);
      }
    }
  }

  const transactions = [];
  if (trxSheet.getLastRow() > 1) {
    const colCount = Math.max(11, Math.min(13, trxSheet.getLastColumn()));
    const rows = trxSheet.getRange(2, 1, trxSheet.getLastRow() - 1, colCount).getValues();
    for (let i = rows.length - 1; i >= 0 && transactions.length < 200; i--) {
      if (String(rows[i][1]) === storeId) {
        let items = [];
        try {
          items = JSON.parse(rows[i][5] || '[]');
        } catch (e) {}
        transactions.push({
          timestamp: String(rows[i][0] || ''),
          receiptId: String(rows[i][2] || ''),
          dateStr: String(rows[i][3] || ''),
          customerStr: String(rows[i][4] || '-'),
          items: Array.isArray(items) ? items : [],
          subtotal: Number(rows[i][6] || 0),
          paidAmount: Number(rows[i][7] || 0),
          remaining: Number(rows[i][8] || 0),
          status: String(rows[i][9] || ''),
          sourceAction: String(rows[i][10] || 'manual'),
          receiptType: String(rows[i][11] || 'biasa'),
          consignmentPlace: String(rows[i][12] || '')
        });
      }
    }
  }

  return {
    profile: profile,
    presets: presets,
    customers: customers,
    consignmentPlaces: consignmentPlaces,
    transactions: transactions
  };
}
