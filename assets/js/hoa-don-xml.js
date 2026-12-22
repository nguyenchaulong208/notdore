// hoa-don-xml.js — NotDore tool: XML hóa đơn điện tử reader & Excel exporter
// Logic trích xuất giữ nguyên từ bản cũ; chỉ thay đổi UI/DOM theo ProMax design system.

'use strict';

// ════════════════════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════════════════════
let selectedFiles = [];
let allRows = [];
let errorLog = [];

// ── Danh sách cột mặc định HIỂN THỊ (đúng bố cục bảng kê hóa đơn) ─────────────
const DEFAULT_VISIBLE_ORDER = [
    "File",
    "Ký hiệu hóa đơn", "Mẫu số", "Số hóa đơn", "Ngày hóa đơn",
    "Tên người mua", "Mã số thuế người mua", "Địa chỉ người mua",
    "Loại hàng hóa dịch vụ", "Tên hàng hóa dịch vụ", "Đơn vị tính", "Số lượng", "Đơn giá",
    "Thành tiền (dòng)", "Tiền phí", "Thuế suất", "Tiền thuế (dòng)",
    "Tỷ lệ % chiết khấu", "Số tiền chiết khấu",
    "Biển kiểm soát", "Trạng thái hóa đơn", "Mã cơ quan thuế", "Mã tra cứu hóa đơn",
];
const DEFAULT_VISIBLE = new Set(DEFAULT_VISIBLE_ORDER);

const userOverride = {};

function isColVisible(col) {
    if (col in userOverride) return userOverride[col];
    return DEFAULT_VISIBLE.has(col);
}

function getVisibleCols() {
    return COLUMNS.filter(c => isColVisible(c));
}

const OPTIONAL_FIXED_COLUMNS = [
    "Đơn vị bán hàng", "Mã số thuế người bán", "Địa chỉ người bán", "Hình thức thanh toán",
    "Tổng tiền (trước thuế)", "Tổng giảm trừ không chịu thuế", "Tổng tiền chiết khấu thương mại",
    "Tổng giảm trừ khác", "Tiền thuế GTGT (tổng)", "Tổng tiền thanh toán", "Tổng tiền thanh toán bằng chữ",
    "Số thứ tự", "Mã hàng hóa dịch vụ", "Đường dẫn/Dữ liệu QR tra cứu", "Link tra cứu hóa đơn",
];

const FIXED_COLUMNS = [...DEFAULT_VISIBLE_ORDER, ...OPTIONAL_FIXED_COLUMNS];

const ALWAYS_COLUMNS = new Set([
    "File", "Ký hiệu hóa đơn", "Mẫu số", "Số hóa đơn", "Ngày hóa đơn",
    "Tên người mua", "Mã số thuế người mua", "Địa chỉ người mua",
    "Loại hàng hóa dịch vụ", "Tên hàng hóa dịch vụ", "Đơn vị tính", "Số lượng", "Đơn giá",
    "Thành tiền (dòng)", "Thuế suất",
]);

const NUMERIC_COLUMNS = new Set([
    "Tổng tiền (trước thuế)", "Tổng giảm trừ không chịu thuế", "Tổng tiền chiết khấu thương mại",
    "Tổng giảm trừ khác", "Tiền thuế GTGT (tổng)", "Tổng tiền thanh toán",
    "Đơn giá", "Số tiền chiết khấu", "Thành tiền (dòng)", "Tiền phí", "Tiền thuế (dòng)"
]);

let COLUMNS = [...FIXED_COLUMNS];

const INTEGER_COLUMNS = new Set(["Số thứ tự", "Số lượng"]);
const PERCENT_COLUMNS = new Set(["Tỷ lệ % chiết khấu", "Thuế suất"]);

const FORCE_TEXT_COLUMNS = new Set([
    "Số hóa đơn", "Ký hiệu hóa đơn", "Mẫu số",
    "Mã số thuế người mua", "Mã số thuế người bán",
    "Mã cơ quan thuế", "Mã tra cứu hóa đơn", "Mã hàng hóa dịch vụ",
]);

const TCHAT_LABELS = {
    '1': 'Hàng hóa, dịch vụ',
    '2': 'Chiết khấu thương mại',
    '3': 'Khuyến mãi không thu tiền',
    '4': 'Ghi chú / diễn giải',
    '5': 'Hàng hóa đặc trưng',
};

const DYNAMIC_NUMERIC = new Set();
function isNumericCol(col) {
    if (FORCE_TEXT_COLUMNS.has(col)) return false;
    return NUMERIC_COLUMNS.has(col) || INTEGER_COLUMNS.has(col) || PERCENT_COLUMNS.has(col) || DYNAMIC_NUMERIC.has(col);
}

function toNumberOrNull(value) {
    if (value === '' || value == null) return null;
    const cleaned = String(value).replace(/,/g, '').replace(/%/g, '').trim();
    if (cleaned === '' || Number.isNaN(Number(cleaned))) return null;
    return Number(cleaned);
}

function formatNumberVN(value, colName) {
    const num = toNumberOrNull(value);
    if (num === null) return esc(value);

    if (INTEGER_COLUMNS.has(colName)) {
        return num.toLocaleString('vi-VN', { maximumFractionDigits: 0 });
    }
    if (PERCENT_COLUMNS.has(colName)) {
        const displayNum = num <= 1 ? (num * 100) : num;
        return displayNum.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    }
    return num.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function findAllDeep(root, localName) {
    const result = [];
    const walk = (node) => {
        for (const child of node.children || []) {
            const name = child.localName || child.tagName || '';
            const local = name.includes(':') ? name.split(':').pop() : name;
            if (local === localName) result.push(child);
            walk(child);
        }
    };
    walk(root);
    return result;
}

function findFirst(root, localName) { return findAllDeep(root, localName)[0] || null; }

function directChildren(node, localName) {
    const out = [];
    for (const child of node.children || []) {
        const name = child.localName || child.tagName || '';
        const local = name.includes(':') ? name.split(':').pop() : name;
        if (local === localName) out.push(child);
    }
    return out;
}

function getTextByTag(root, tag) {
    if (!root) return '';
    const node = findFirst(root, tag);
    return node ? (node.textContent || '').trim() : '';
}

function getTextByAnyTag(root, tags) {
    for (const tag of tags) {
        const val = getTextByTag(root, tag);
        if (val) return val;
    }
    return '';
}

function collectFieldPairs(container, prefix = '') {
    const result = {};
    for (const ttin of directChildren(container, 'TTin')) {
        const truong = findFirst(ttin, 'TTruong');
        const dlieu = findFirst(ttin, 'DLieu');
        const key = truong ? (truong.textContent || '').trim() : '';
        if (!key) continue;
        result[prefix ? `${prefix}: ${key}` : key] = dlieu ? (dlieu.textContent || '').trim() : '';
    }
    return result;
}

function collectAllTTKhac(node, prefix = '') {
    if (!node) return {};
    let result = {};
    for (const ttkhac of directChildren(node, 'TTKhac')) {
        Object.assign(result, collectFieldPairs(ttkhac, prefix));
    }
    return result;
}

function detectInvoiceStatus(root, ttchung) {
    return getTextByAnyTag(ttchung, ['TTHDon', 'TrangThai', 'TThai'])
        || getTextByAnyTag(root, ['TrangThaiHDon', 'TrangThai']);
}

// ── Giải mã dữ liệu QR hóa đơn điện tử (TLV — QĐ 1450/QĐ-TCT) ─────────────────
function decodeQRTLV(str) {
    const fields = [];
    let i = 0;
    while (i + 4 <= str.length) {
        const tag = str.slice(i, i + 2);
        const lenStr = str.slice(i + 2, i + 4);
        if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) break;
        const len = parseInt(lenStr, 10);
        if (i + 4 + len > str.length) break;
        fields.push({ tag, value: str.slice(i + 4, i + 4 + len) });
        i += 4 + len;
    }
    return fields;
}

function findLookupToken(fields, depth = 0) {
    let best = '';
    for (const f of fields) {
        const v = f.value;
        const nested = (depth < 3 && v.length > 20) ? decodeQRTLV(v) : [];
        if (nested.length > 1) {
            const nestedBest = findLookupToken(nested, depth + 1);
            if (nestedBest.length > best.length) best = nestedBest;
        } else if (/^[A-Za-z0-9_-]{20,}$/.test(v) && !/^\d+$/.test(v) && v.length > best.length) {
            best = v;
        }
    }
    return best;
}

function decodeInvoiceQR(qrCode, maCQThue) {
    if (!qrCode) return { lookupCode: '', lookupUrl: '' };
    const trimmed = qrCode.trim();
    if (/^https?:\/\//i.test(trimmed)) {
        return { lookupCode: '', lookupUrl: trimmed };
    }
    const fields = decodeQRTLV(trimmed);
    if (!fields.length) return { lookupCode: '', lookupUrl: '' };

    const token = findLookupToken(fields);
    let lookupCode = token;

    if (maCQThue && token.startsWith(maCQThue)) {
        lookupCode = token.slice(maCQThue.length);
    }

    return { lookupCode, lookupUrl: '' };
}

function parseInvoice(xmlString, fileName) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'text/xml');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) throw new Error('XML không hợp lệ: ' + parseErr.textContent.slice(0, 120));

    const root = doc.documentElement;
    const dlhdon = findFirst(root, 'DLHDon') || root;
    const ttchung = findFirst(dlhdon, 'TTChung') || dlhdon;
    const ndhdon = findFirst(dlhdon, 'NDHDon') || dlhdon;
    const nban = findFirst(ndhdon, 'NBan');
    const nmua = findFirst(ndhdon, 'NMua');
    const ttoan = findFirst(ndhdon, 'TToan');

    const commonExtra = {
        ...collectAllTTKhac(dlhdon),
        ...collectAllTTKhac(ttchung),
        ...collectAllTTKhac(nban, 'Người bán'),
        ...collectAllTTKhac(nmua, 'Người mua'),
        ...collectAllTTKhac(ttoan),
    };

    const maCQThue = getTextByTag(root, 'MCCQT');
    const qrCode = getTextByTag(root, 'DLQRCode');
    const qrDecoded = decodeInvoiceQR(qrCode, maCQThue);

    const transactionIdDirect = getTextByAnyTag(ttchung, ['TransactionID', 'MTBaoMat', 'MaBiMat', 'MTraCuu'])
        || getTextByAnyTag(dlhdon, ['TransactionID'])
        || getTextByAnyTag(root, ['TransactionID']);
    const transactionIdFromExtra = commonExtra['TransactionID'] || '';
    delete commonExtra['TransactionID'];

    const maTraCuu = transactionIdDirect || transactionIdFromExtra || qrDecoded.lookupCode;
    const linkTraCuu = qrDecoded.lookupUrl;
    const trangThai = detectInvoiceStatus(root, ttchung);

    const common = {
        "File":                              fileName,
        "Ký hiệu hóa đơn":                  getTextByTag(ttchung, 'KHHDon'),
        "Mẫu số":                            getTextByTag(ttchung, 'KHMSHDon'),
        "Số hóa đơn":                        getTextByTag(ttchung, 'SHDon'),
        "Ngày hóa đơn":                      getTextByTag(ttchung, 'NLap'),
        "Tên người mua":                     nmua ? getTextByTag(nmua, 'Ten')  : '',
        "Mã số thuế người mua":              nmua ? getTextByTag(nmua, 'MST')  : '',
        "Địa chỉ người mua":                 nmua ? getTextByTag(nmua, 'DChi') : '',
        "Tiền phí":                          ttoan ? getTextByAnyTag(ttoan, ['TPhi', 'TTPhi', 'Phi']) : '',
        "Trạng thái hóa đơn":                trangThai,
        "Mã cơ quan thuế":                   maCQThue,
        "Mã tra cứu hóa đơn":                 maTraCuu,
        "Đơn vị bán hàng":                   nban ? getTextByTag(nban, 'Ten')  : '',
        "Mã số thuế người bán":               nban ? getTextByTag(nban, 'MST')  : '',
        "Địa chỉ người bán":                 nban ? getTextByTag(nban, 'DChi') : '',
        "Hình thức thanh toán":              getTextByTag(ttchung, 'HTTToan'),
        "Tổng tiền (trước thuế)":            ttoan ? getTextByTag(ttoan, 'TgTCThue')  : '',
        "Tổng giảm trừ không chịu thuế":     ttoan ? getTextByTag(ttoan, 'TGTKCThue') : '',
        "Tổng tiền chiết khấu thương mại":   ttoan ? getTextByTag(ttoan, 'TTCKTMai')  : '',
        "Tổng giảm trừ khác":                ttoan ? getTextByTag(ttoan, 'TGTKhac')   : '',
        "Tiền thuế GTGT (tổng)":             ttoan ? getTextByTag(ttoan, 'TgTThue')   : '',
        "Tổng tiền thanh toán":              ttoan ? getTextByTag(ttoan, 'TgTTTBSo')  : '',
        "Tổng tiền thanh toán bằng chữ":     ttoan ? getTextByTag(ttoan, 'TgTTTBChu') : '',
        "Đường dẫn/Dữ liệu QR tra cứu":      qrCode,
        "Link tra cứu hóa đơn":              linkTraCuu,
        ...commonExtra,
    };

    const items = findAllDeep(ndhdon, 'HHDVu');
    if (!items.length) return [{ ...common }];

    return items.map(item => {
        const tchat = getTextByTag(item, 'TChat');
        const ttHDTrung = findFirst(item, 'TTHHDTrung');
        const itemExtra = {
            ...collectAllTTKhac(item),
            ...(ttHDTrung ? collectFieldPairs(ttHDTrung, 'Đặc trưng') : {}),
        };

        const thTienRaw = getTextByTag(item, 'ThTien');
        const tsuatRaw = getTextByTag(item, 'TSuat');
        const thanhTienNum = toNumberOrNull(thTienRaw);
        const tsuatNum = toNumberOrNull(tsuatRaw);
        let tienThueDong = '';
        if (thanhTienNum !== null && tsuatNum !== null) {
            const percent = tsuatNum <= 1 ? tsuatNum * 100 : tsuatNum;
            tienThueDong = Math.round(thanhTienNum * percent) / 100;
        }

        return {
            ...common,
            "Loại hàng hóa dịch vụ":  TCHAT_LABELS[tchat] || (tchat ? `Khác (${tchat})` : ''),
            "Số thứ tự":               getTextByTag(item, 'STT'),
            "Mã hàng hóa dịch vụ":     getTextByTag(item, 'MHHDVu'),
            "Tên hàng hóa dịch vụ":    getTextByTag(item, 'THHDVu'),
            "Đơn vị tính":             getTextByTag(item, 'DVTinh'),
            "Số lượng":                getTextByTag(item, 'SLuong'),
            "Đơn giá":                 getTextByTag(item, 'DGia'),
            "Thành tiền (dòng)":       thTienRaw,
            "Thuế suất":               tsuatRaw,
            "Tiền thuế (dòng)":        tienThueDong,
            "Tỷ lệ % chiết khấu":      getTextByTag(item, 'TLCKhau'),
            "Số tiền chiết khấu":      getTextByTag(item, 'STCKhau'),
            ...itemExtra,
        };
    });
}

function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatBytes(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b/1024).toFixed(1) + ' KB';
    return (b/1048576).toFixed(1) + ' MB';
}

// ── Logging ────────────────────────────────────────────────────────────────────
const LOG_BATCH = 10;
let logRendered = 0;

function log(msg, type = 'info') {
    errorLog.push({ msg, type });
    renderLog();
}

function clearLog() {
    errorLog = [];
    logRendered = 0;
    const box = document.getElementById('log-box');
    if (box) {
        box.innerHTML = '';
        box.style.display = 'none';
    }
    const logWrap = document.getElementById('btn-toggle-log-wrap');
    if (logWrap) logWrap.remove();
}

function renderLog() {
    const box = document.getElementById('log-box');
    if (!box || !errorLog.length) return;
    box.style.display = 'block';
    let logWrap = document.getElementById('btn-toggle-log-wrap');

    const next = logRendered;
    const end = Math.min(next + LOG_BATCH, errorLog.length);
    let html = '';
    for (let i = next; i < end; i++) {
        const icon = errorLog[i].type === 'err' ? '🔴' : '🟢';
        html += `<div class="nd-log-entry">${icon} ${errorLog[i].msg}</div>`;
    }
    box.insertAdjacentHTML('beforeend', html);
    logRendered = end;
    box.scrollTop = box.scrollHeight;

    // Toggle button
    if (!logWrap) {
        logWrap = document.createElement('div');
        logWrap.id = 'btn-toggle-log-wrap';
        logWrap.style.cssText = 'text-align:center;margin:8px 0';
        const btn = document.createElement('button');
        btn.className = 'hd-btn';
        btn.addEventListener('click', toggleLog);
        btn.setAttribute('data-hdlog', '1');
        btn.innerHTML = '<i class="fas fa-chevron-down me-1"></i>Xem log';
        logWrap.appendChild(btn);
        box.after(logWrap);
    }
    const logBtn = logWrap.querySelector('button');
    if (logBtn) {
        logBtn.innerHTML = `<i class="fas fa-chevron-${logRendered >= errorLog.length ? 'up' : 'down'} me-1"></i>Xem log (${errorLog.length} entry)`;
    }
}

function toggleLog() {
    if (logRendered < errorLog.length) {
        logRendered = 0;
        const box = document.getElementById('log-box');
        if (box) box.innerHTML = '';
    }
    renderLog();
}

// ── File list ──────────────────────────────────────────────────────────────────
const FILE_BATCH = 10;
let fileRendered = 0;

function updateFileList() {
    const wrap = document.getElementById('file-list-wrap');
    if (!selectedFiles.length) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'block';
    document.getElementById('file-count-label').textContent = `${selectedFiles.length} file đã chọn`;
    renderFileList();
    document.getElementById('btn-run').disabled = false;
}

function renderFileList() {
    const list = document.getElementById('file-list');
    const next = fileRendered;
    const end = Math.min(next + FILE_BATCH, selectedFiles.length);
    let html = '';
    for (let i = next; i < end; i++) {
        const f = selectedFiles[i];
        html += `<li class="nd-file-item">
            <i class="fas fa-file-code me-1"></i>
            <span class="nd-file-name">${esc(f.name)}</span>
            <span class="nd-file-size">${formatBytes(f.size)}</span>
            <button class="nd-file-remove" data-idx="${i}" title="Xóa file này"><i class="fas fa-times"></i></button>
        </li>`;
    }
    list.insertAdjacentHTML('beforeend', html);
    fileRendered = end;

    // Nút xem thêm (dùng createElement + addEventListener, không innerHTML onclick)
    let loadMore = document.getElementById('btn-file-load-more');
    if (end < selectedFiles.length) {
        if (!loadMore) {
            loadMore = document.createElement('div');
            loadMore.id = 'btn-file-load-more';
            loadMore.style.cssText = 'text-align:center;margin:8px 0';
            const btn = document.createElement('button');
            btn.className = 'hd-btn';
            btn.addEventListener('click', loadMoreFiles);
            btn.textContent = `Xem thêm (${selectedFiles.length - end} files)`;
            loadMore.appendChild(btn);
            document.getElementById('file-list-wrap').appendChild(loadMore);
        } else {
            loadMore.querySelector('button').textContent = `Xem thêm (${selectedFiles.length - end} files)`;
        }
        loadMore.style.display = '';
    } else if (loadMore) {
        loadMore.style.display = 'none';
    }
}

function loadMoreFiles() {
    fileRendered = 0;
    document.getElementById('file-list').innerHTML = '';
    renderFileList();
}

function addFiles(files) {
    const existing = new Set(selectedFiles.map(f => `${f.name}|${f.size}|${f.lastModified}`));
    for (const f of files) {
        const key = `${f.name}|${f.size}|${f.lastModified}`;
        if (!existing.has(key)) {
            selectedFiles.push(f);
            existing.add(key);
        }
    }
    selectedFiles.sort((a, b) => a.name.localeCompare(b.name));
    updateFileList();
}

// ── Column panel ───────────────────────────────────────────────────────────────
function buildColPanel() {
    const grid = document.getElementById('col-grid');
    grid.innerHTML = '';
    COLUMNS.forEach(col => {
        const isExtra = !DEFAULT_VISIBLE.has(col);
        const visible = isColVisible(col);

        const label = document.createElement('label');
        label.className = `hd-col-item ${isExtra ? 'hd-col-item--extra' : ''}`;
        label.title = isExtra ? 'Thông tin bổ sung (ẩn mặc định)' : 'Cột thường dùng';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = visible;
        cb.addEventListener('change', () => {
            userOverride[col] = cb.checked;
            try { localStorage.setItem('hdxml_userCols', JSON.stringify(userOverride)); } catch (e) { /* ignore */ }
            renderPreview();
        });

        const icon = document.createElement('i');
        icon.className = isExtra ? 'fas fa-eye-slash fa-xs me-1' : 'fas fa-check fa-xs me-1';

        label.append(cb, icon, document.createTextNode(col));
        grid.appendChild(label);
    });
}

// ── Preview rendering (scroll + load more) ─────────────────────────────────────
const LOAD_BATCH = 100;
let renderedUntil = 0;

function renderPreview() {
    const cols = getVisibleCols();
    allRows = allRows || [];

    document.getElementById('preview-outer').style.display = 'block';

    // Header (luôn render lại vì cột có thể thay đổi)
    const thead = document.getElementById('preview-thead');
    thead.innerHTML = `<tr>${cols.map(c => {
        const cls = [isNumericCol(c) ? 'num' : '', !DEFAULT_VISIBLE.has(c) ? 'th-extra' : ''].filter(Boolean).join(' ');
        return `<th class="${cls}">${esc(c)}</th>`;
    }).join('')}</tr>`;

    // Append rows (giữ lại rows cũ, thêm tiếp)
    const tbody = document.getElementById('preview-tbody');
    const next = renderedUntil;
    const end = Math.min(next + LOAD_BATCH, allRows.length);
    let html = '';
    for (let i = next; i < end; i++) {
        const r = allRows[i];
        html += `<tr>${cols.map(c => {
            const isNum = isNumericCol(c);
            const isExtra = !DEFAULT_VISIBLE.has(c);
            const display = isNum ? formatNumberVN(r[c], c) : esc(r[c]);
            const cls = [isNum ? 'num' : '', isExtra ? 'td-extra' : ''].filter(Boolean).join(' ');
            return `<td class="${cls}">${display}</td>`;
        }).join('')}</tr>`;
    }
    tbody.insertAdjacentHTML('beforeend', html);
    renderedUntil = end;

    // Note
    document.getElementById('preview-note').textContent =
        allRows.length > LOAD_BATCH
            ? `Đã hiện ${end}/${allRows.length} dòng — cuộn xuống để tải tiếp`
            : `${allRows.length} dòng`;

    // Load more button nếu còn data
    let loadMore = document.getElementById('btn-load-more');
    if (end < allRows.length) {
        if (!loadMore) {
            const wrap = document.querySelector('.hd-table-wrap');
            loadMore = document.createElement('div');
            loadMore.id = 'btn-load-more';
            loadMore.style.cssText = 'text-align:center;margin:12px 0 4px';
            const btn = document.createElement('button');
            btn.className = 'hd-btn primary';
            btn.addEventListener('click', loadMoreRows);
            btn.textContent = `Tải thêm (${allRows.length - end} dòng còn lại)`;
            loadMore.appendChild(btn);
            wrap.after(loadMore);
        } else {
            loadMore.querySelector('button').textContent = `Tải thêm (${allRows.length - end} dòng còn lại)`;
        }
        loadMore.style.display = '';
    } else if (loadMore) {
        loadMore.style.display = 'none';
    }

    buildColPanel();
}

function loadMoreRows() {
    renderPreview();
}

// Auto-load when scrolling near bottom (debounce)
(function initScrollLoad() {
    const wrap = document.querySelector('.hd-table-wrap');
    if (!wrap) return;
    let ticking = false;
    wrap.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const { scrollTop, scrollHeight, clientHeight } = wrap;
            if (scrollHeight - scrollTop - clientHeight < 200 && renderedUntil < allRows.length) {
                renderPreview();
            }
            ticking = false;
        });
    });
})();

// ── Main processing ────────────────────────────────────────────────────────────
async function processFiles() {
    allRows = [];
    errorLog = [];
    renderedUntil = 0;
    const tbody = document.getElementById('preview-tbody');
    if (tbody) tbody.innerHTML = '';
    clearLog();
    document.getElementById('stats-section').style.display = 'none';
    document.getElementById('preview-outer').style.display = 'none';

    const btn = document.getElementById('btn-run');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang xử lý...';

    const invoiceSet = new Set();

    for (const file of selectedFiles) {
        try {
            const text = await file.text();
            const rows = parseInvoice(text, file.name);
            allRows.push(...rows);
            if (rows.length) invoiceSet.add(rows[0]["Số hóa đơn"] || file.name);
            log(`✓ ${file.name} — ${rows.length} dòng hàng`, 'info');
        } catch (e) {
            errorLog.push({ file: file.name, msg: e.message });
            log(`✗ ${file.name} — ${e.message}`, 'err');
        }
    }

    recomputeColumns();
    detectNumericColumns();

    document.getElementById('stat-files').textContent = selectedFiles.length;
    document.getElementById('stat-invoices').textContent = invoiceSet.size;
    document.getElementById('stat-rows').textContent = allRows.length;
    document.getElementById('stat-errors').textContent = errorLog.length;
    document.getElementById('stats-section').style.display = 'grid';

    if (allRows.length) {
        renderPreview();
        document.getElementById('btn-export').disabled = false;
        document.getElementById('btn-cols').style.display = '';
    } else {
        document.getElementById('btn-export').disabled = true;
        document.getElementById('btn-cols').style.display = 'none';
    }

    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-play me-2"></i>Xử lý &amp; Xem kết quả';
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src; s.onload = resolve;
        s.onerror = () => reject(new Error('Không tải được: ' + src));
        document.head.appendChild(s);
    });
}

// ── Excel export ───────────────────────────────────────────────────────────────
const THIN_BORDER = { style: 'thin', color: { argb: 'FFE0E0E8' } };
const CELL_BORDER = { top: THIN_BORDER, left: THIN_BORDER, bottom: THIN_BORDER, right: THIN_BORDER };

function colLetter(idx) {
    let n = idx + 1, s = '';
    while (n > 0) {
        const rem = (n - 1) % 26;
        s = String.fromCharCode(65 + rem) + s;
        n = Math.floor((n - 1) / 26);
    }
    return s;
}

async function exportExcel() {
    if (!allRows.length) return;
    const btn = document.getElementById('btn-export');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang tạo file...';
    try {
        if (!window.ExcelJS) await loadScript('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
        const ExcelJS = window.ExcelJS;

        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'NotDore';
        workbook.created = new Date();

        const sheet = workbook.addWorksheet('Hóa đơn', {
            views: [{ state: 'frozen', ySplit: 1 }],
        });

        const VISIBLE = getVisibleCols();
        sheet.columns = VISIBLE.map(c => {
            const sample = allRows.slice(0, 80).map(r => String(r[c] ?? '').length);
            const width = Math.min(Math.max(c.length, ...sample) + 3, 42);
            return { header: c, key: c, width };
        });

        const headerRow = sheet.getRow(1);
        headerRow.height = 26;
        headerRow.eachCell(cell => {
            cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFED6524' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = CELL_BORDER;
        });

        allRows.forEach((r, idx) => {
            const rowValues = {};
            VISIBLE.forEach(c => {
                const raw = r[c] ?? '';
                if (FORCE_TEXT_COLUMNS.has(c)) {
                    rowValues[c] = String(raw);
                } else if (PERCENT_COLUMNS.has(c)) {
                    const num = toNumberOrNull(raw);
                    rowValues[c] = num !== null ? (num <= 1 ? num : num / 100) : raw;
                } else if (INTEGER_COLUMNS.has(c)) {
                    const num = toNumberOrNull(raw);
                    rowValues[c] = num !== null ? Math.round(num) : raw;
                } else if (NUMERIC_COLUMNS.has(c) || DYNAMIC_NUMERIC.has(c)) {
                    const num = toNumberOrNull(raw);
                    rowValues[c] = num !== null ? num : raw;
                } else {
                    rowValues[c] = raw;
                }
            });
            const row = sheet.addRow(rowValues);
            row.eachCell((cell, colNumber) => {
                const colName = VISIBLE[colNumber - 1];
                cell.border = CELL_BORDER;
                cell.font = { size: 10.5, name: 'Calibri' };
                if (FORCE_TEXT_COLUMNS.has(colName)) {
                    cell.numFmt = '@';
                    cell.alignment = { horizontal: 'left', vertical: 'middle' };
                } else if (PERCENT_COLUMNS.has(colName)) {
                    cell.numFmt = '0.00%';
                    cell.alignment = { horizontal: 'right', vertical: 'middle' };
                } else if (INTEGER_COLUMNS.has(colName)) {
                    cell.numFmt = '#,##0';
                    cell.alignment = { horizontal: 'right', vertical: 'middle' };
                } else if (NUMERIC_COLUMNS.has(colName) || DYNAMIC_NUMERIC.has(colName)) {
                    cell.numFmt = '#,##0.00';
                    cell.alignment = { horizontal: 'right', vertical: 'middle' };
                } else {
                    cell.alignment = { vertical: 'middle' };
                }
                if (idx % 2 === 1) {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F7FB' } };
                }
            });
        });

        sheet.autoFilter = { from: 'A1', to: `${colLetter(VISIBLE.length - 1)}1` };
        sheet.properties.defaultRowHeight = 20;

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const date = new Date().toISOString().slice(0, 10);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tong_hop_hoa_don_${date}.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    } catch (e) {
        alert('Không thể xuất Excel: ' + e.message);
    }
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-file-excel me-2"></i>Xuất Excel';
}

function recomputeColumns() {
    const hasValue = new Set();
    for (const row of allRows) {
        for (const [key, val] of Object.entries(row)) {
            if (val !== '' && val != null) hasValue.add(key);
        }
    }

    const seen = new Set();
    const cols = [];

    for (const c of FIXED_COLUMNS) {
        if (ALWAYS_COLUMNS.has(c)) { cols.push(c); seen.add(c); }
    }
    for (const c of FIXED_COLUMNS) {
        if (!seen.has(c) && hasValue.has(c)) { cols.push(c); seen.add(c); }
    }
    for (const row of allRows) {
        for (const key of Object.keys(row)) {
            if (!seen.has(key) && hasValue.has(key)) { seen.add(key); cols.push(key); }
        }
    }

    COLUMNS = cols;
}

function detectNumericColumns() {
    DYNAMIC_NUMERIC.clear();
    const SAMPLE = 80;
    for (const col of COLUMNS) {
        if (NUMERIC_COLUMNS.has(col) || INTEGER_COLUMNS.has(col) || PERCENT_COLUMNS.has(col) || FORCE_TEXT_COLUMNS.has(col)) continue;
        let numericCount = 0, total = 0;
        for (let i = 0; i < Math.min(allRows.length, SAMPLE); i++) {
            const v = allRows[i][col];
            if (v === undefined || v === null || v === '') continue;
            total++;
            if (toNumberOrNull(v) !== null) numericCount++;
        }
        if (total > 0 && numericCount / total >= 0.6) {
            DYNAMIC_NUMERIC.add(col);
        }
    }
}

// ── CSS for file list & column panel (scoped to this tool) ────────────────────
function injectStyles() {
    if (document.getElementById('hd-style-scoped')) return;
    const style = document.createElement('style');
    style.id = 'hd-style-scoped';
    style.textContent = `
        .nd-file-item {
            display: flex; align-items: center; gap: 10px; padding: 8px 0;
            border-bottom: 1px solid var(--hd-line); font-size: .9rem;
        }
        .nd-file-item:first-child { padding-top: 0; }
        .nd-file-name { font-weight: 600; flex: 1; }
        .nd-file-size { color: var(--hd-muted); font-size: .84rem; white-space: nowrap; }
        .nd-file-remove { background: none; border: none; cursor: pointer; color: var(--hd-muted); padding: 4px; border-radius: 4px; }
        .nd-file-remove:hover { color: var(--hd-red); background: #fff3f3; }

        .hd-col-item { display: flex; align-items: center; gap: 8px; font-size: .88rem; cursor: pointer; padding: 4px 0; }
        .hd-col-item--extra { color: var(--hd-muted); font-style: italic; }

        .nd-log-entry { padding: 4px 0; font-size: .88rem; line-height: 1.5; }
    `;
    document.head.appendChild(style);
}

// ── DOM ready ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    injectStyles();

    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    // Load saved column preferences
    try {
        const saved = localStorage.getItem('hdxml_userCols');
        if (saved) Object.assign(userOverride, JSON.parse(saved));
    } catch (e) { }

    // ── File handling ──────────────────────────────────────────────────────────
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('drag');
        addFiles([...e.dataTransfer.files].filter(f => f.name.toLowerCase().endsWith('.xml')));
    });

    fileInput.addEventListener('change', () => { addFiles([...fileInput.files]); fileInput.value = ''; });

    document.getElementById('file-list').addEventListener('click', e => {
        const btn = e.target.closest('[data-idx]');
        if (!btn) return;
        selectedFiles.splice(Number(btn.dataset.idx), 1);
        updateFileList();
        if (!selectedFiles.length) document.getElementById('btn-run').disabled = true;
    });

    document.getElementById('btn-clear').addEventListener('click', () => {
        selectedFiles = []; allRows = []; errorLog = [];
        fileRendered = 0; logRendered = 0;
        const fl = document.getElementById('file-list');
        if (fl) fl.innerHTML = '';
        const fm = document.getElementById('btn-file-load-more');
        if (fm) fm.remove();
        updateFileList();
        document.getElementById('btn-run').disabled = true;
        document.getElementById('btn-export').disabled = true;
        document.getElementById('btn-cols').style.display = 'none';
        document.getElementById('col-panel').style.display = 'none';
        document.getElementById('stats-section').style.display = 'none';
        document.getElementById('preview-outer').style.display = 'none';
        clearLog();
    });

    document.getElementById('btn-cols').addEventListener('click', () => {
        const panel = document.getElementById('col-panel');
        const open = panel.style.display === 'block';
        panel.style.display = open ? 'none' : 'block';
        document.getElementById('btn-cols').innerHTML = open
            ? '<i class="fas fa-table-columns me-1"></i>Chọn cột'
            : '<i class="fas fa-times me-1"></i>Đóng bộ chọn';
    });

    document.getElementById('btn-run').addEventListener('click', processFiles);
    document.getElementById('btn-export').addEventListener('click', exportExcel);
    document.getElementById('btn-toggle-log').addEventListener('click', () => {
        const box = document.getElementById('log-box');
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
    });
});
