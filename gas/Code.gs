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

const SHEET_NAMES = {
  PROFILE: 'Profil_Toko',
  PRODUCTS: 'Produk',
  CUSTOMERS: 'Pelanggan',
  TRANSACTIONS: 'Transaksi_Nota'
};

const SHEET_HEADERS = {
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
    'source_action'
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
  const clean = String(storeId || '').trim();
  return clean || 'DEFAULT-STORE';
}

/**
 * Endpoint GET:
 * - ?action=ping&storeId=... -> Cek koneksi Web App GAS
 * - ?action=pull&storeId=... -> Ambil profil, produk, dan pelanggan milik storeId
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || 'ping').trim();
    const storeId = sanitizeStoreId_(params.storeId);

    if (action === 'ping') {
      setupDatabase();
      return jsonResponse_({
        ok: true,
        status: 'connected',
        app: 'E-NOTA by RASH Studio',
        storeId: storeId,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      const data = pullStoreData_(storeId);
      return jsonResponse_({
        ok: true,
        action: 'pull',
        storeId: storeId,
        data: data,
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

    let result = {};
    switch (action) {
      case 'save_transaction':
        result = saveTransaction_(storeId, payload);
        break;
      case 'sync_customer':
        result = syncCustomer_(storeId, payload);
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
    String(payload.sourceAction || 'manual')
  ];

  if (lastRow > 1) {
    const existingKeys = sheet.getRange(2, 2, lastRow - 1, 2).getValues();
    for (let i = 0; i < existingKeys.length; i++) {
      if (String(existingKeys[i][0]) === storeId && String(existingKeys[i][1]) === receiptId) {
        sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
        if (payload.customerStr && payload.customerStr !== '-') {
          syncCustomer_(storeId, { customerName: payload.customerStr });
        }
        return { updated: true, receiptId: receiptId };
      }
    }
  }

  sheet.appendRow(row);

  if (payload.customerStr && payload.customerStr !== '-') {
    syncCustomer_(storeId, { customerName: payload.customerStr });
  }

  return { saved: true, receiptId: receiptId };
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
  return results;
}

function pullStoreData_(storeId) {
  const profileSheet = getOrCreateSheet_(SHEET_NAMES.PROFILE);
  const productSheet = getOrCreateSheet_(SHEET_NAMES.PRODUCTS);
  const customerSheet = getOrCreateSheet_(SHEET_NAMES.CUSTOMERS);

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

  return {
    profile: profile,
    presets: presets,
    customers: customers
  };
}
