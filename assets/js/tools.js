/**
 * tools.js — trang chủ: lưới công cụ + danh mục bên phải.
 * Dữ liệu: NotDoreDB.getCatalog() — Supabase.
 * Giới hạn hiển thị: 4 tile mặc định, xem tất cả hoặc tìm kiếm để mở rộng; MAX_TILES giới hạn 20 block (4x5).
 * Danh mục bên phải: nhóm công cụ nội bộ + nhóm link ngoài (trỏ về thư viện).
 */
(function () {
  'use strict';

  const DB = window.NotDoreDB;
  const { escapeHtml: esc, matches } = DB.util;

  const $ = (id) => document.getElementById(id);

  const MAX_TILES = 20;


  const state = {
    all: [],
    q: '',
    collapsed: true,
  };

  const hostOf = (url) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  };

  const chipHtml = (chip) => `
    <a class="nd-chip" href="${esc(chip.href)}">
      ${esc(chip.name)}<span class="nd-chip-count">${esc(String(chip.count))}</span>
    </a>`;

  const cardHtml = (item) => {
    const ext = item.external;
    const tags = (item.tags || []).slice(0, 2);
    const meta = ext
      ? `<span class="nd-tool-domain">${esc(hostOf(item.url))}</span>`
      : tags.map((t) => `<span class="nd-tool-tag">${esc(t)}</span>`).join(' ');

    return `
      <a class="nd-tool-card ${ext ? 'nd-tool-card--ext' : 'nd-tool-card--int'}"
         href="${esc(item.url)}"
         ${ext ? 'target="_blank" rel="noopener noreferrer"' : ''}>
        <span class="nd-tool-top">
          <span class="nd-tool-icon"><i class="fas ${esc(item.icon)}" aria-hidden="true"></i></span>
          <span class="nd-tool-badge ${ext ? 'nd-tool-badge--ext' : ''}">${ext ? 'Bên ngoài' : 'Nội bộ'}</span>
        </span>
        <h2 class="nd-tool-name">${esc(item.name)}</h2>
        <p class="nd-tool-desc">${esc(item.description || '')}</p>
        <span class="nd-tool-foot">
          <span class="nd-tool-meta">${meta}</span>
          <span class="nd-tool-go" aria-hidden="true">
            <i class="fas ${ext ? 'fa-arrow-up-right-from-square' : 'fa-arrow-right'}"></i>
          </span>
        </span>
      </a>`;
  };

  const render = () => {
    const grid = $('tools-grid');
    const sub = $('tools-sub');
    const note = $('tools-note');
    if (!grid) return;

    const q = state.q.trim();
    const filtered = q
      ? state.all.filter((x) => matches(
          [x.name, x.description, ...(x.tags || []), x.group || ''].join(' '),
          q,
        ))
      : state.all;

    const showAll = Boolean(q) || !state.collapsed;
    const shown = filtered.slice(0, showAll ? filtered.length : 4).slice(0, MAX_TILES);

    grid.innerHTML = shown.length
      ? shown.map(cardHtml).join('')
      : `<p class="nd-empty">
           <i class="fas fa-magnifying-glass me-2" aria-hidden="true"></i>
           Không tìm thấy công cụ phù hợp.
         </p>`;

    if (sub) {
      const internal = state.all.filter((x) => !x.external).length;
      const external = state.all.filter((x) => x.external).length;
      sub.textContent = q
        ? `${filtered.length} kết quả cho “${q}”`
        : `${state.all.length} công cụ · ${internal} nội bộ · ${external} bên ngoài`;
    }

    if (note) {
      const hiddenCount = Math.max(0, filtered.length - MAX_TILES);
      note.hidden = hiddenCount === 0;
      note.textContent = hiddenCount
        ? `Đang hiển thị ${MAX_TILES} / ${filtered.length} công cụ. Dùng ô tìm kiếm để thu hẹp.`
        : '';
    }

    const toggle = $('tools-toggle');
    if (toggle) {
      const hasMore = filtered.length > 4 && !q;
      toggle.hidden = !hasMore;
      toggle.textContent = state.collapsed
        ? `Xem tất cả ${filtered.length} công cụ`
        : 'Thu gọn';
      toggle.setAttribute('aria-expanded', String(!state.collapsed));
    }
  };

  const renderSidebar = (catalog) => {
    const tools = catalog.tools || [];
    const categories = catalog.categories || [];
    const external = catalog.external || [];
    const toolUrl = (t) => t.id === 'dia-gioi-hanh-chinh' ? 'tools/admin-divisions.html' : t.url;

    const setCount = (id, text) => {
      const el = $(id);
      if (el) el.textContent = text;
    };

    const emptyPanel = (icon, title, href, cta, testid) => `
      <div class="nd-side-empty" data-testid="${testid}" data-empty="true">
        <i class="fas ${icon}" aria-hidden="true"></i>
        <p>${title}</p>
        <a class="nd-side-link" href="${href}">${cta}</a>
      </div>`;

    const intHost = $('side-internal');
    if (intHost) {
      const chips = categories
        .map((c) => {
          const list = tools.filter((t) => t.categoryId === c.id);
          return {
            name: c.name,
            count: list.length,
            href: list[0] ? toolUrl(list[0]) : '#cong-cu',
          };
        })
        .filter((c) => c.count > 0);

      intHost.innerHTML = chips.length
        ? chips.map(chipHtml).join('')
        : emptyPanel('fa-toolbox', 'Chưa có công cụ', '#cong-cu', 'Xem công cụ', 'side-internal-empty');

      const activeCategories = categories.filter((c) =>
        tools.some((t) => t.categoryId === c.id),
      ).length;
      setCount('side-internal-count', `${tools.length} công cụ · ${activeCategories} danh mục`);
    }

    const internalLink = $('side-internal-link');
    if (internalLink) {
      internalLink.href = '#cong-cu';
    }

    const extHost = $('side-external');
    if (extHost) {
      const groups = [...new Set(external.map((e) => e.group))];
      const chips = groups.map((group, i) => ({
        name: group,
        count: external.filter((e) => e.group === group).length,
        href: `library.html#lib-cat-${i}`,
      }));

      extHost.innerHTML = chips.length
        ? chips.map(chipHtml).join('')
        : emptyPanel('fa-book-open', 'Chưa có link ngoài.', 'library.html', 'Mở thư viện', 'side-external-empty');

      setCount('side-external-count', external.length ? `${external.length} link` : '0 link');
    }
  };


  const bind = () => {
    const toggle = $('tools-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        state.collapsed = !state.collapsed;
        render();
      });
    }

    const input = $('tool-search');
    if (!input) return;

    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.q = input.value;
        render();
      }, 90);
    });
  };

  const init = async () => {


    try {
      const catalog = await DB.getCatalog();

      const internal = (catalog.tools || []).map((t) => ({
        name: t.name,
        description: t.description,
        icon: t.icon || 'fa-toolbox',
        // DB có thể còn URL cũ; ưu tiên đường dẫn mới.
        url: t.id === 'dia-gioi-hanh-chinh' ? 'tools/admin-divisions.html' : t.url,
        categoryId: t.categoryId || null,
        tags: t.tags || [],
        external: false,
      }));

      // Thêm công cụ nội bộ mới (chưa có trong Supabase)
      const localTools = [
        { name: 'Đọc XML BHXH', description: 'Đọc và trình bày file XML BHXH D02-TS, TK1-TS trực tiếp trên trình duyệt — xem thông tin dễ đọc, tìm kiếm, in hoặc lưu PDF', icon: 'fa-file-code', categoryId: 'bhxh', url: 'tools/read-bhxh-xml.html', tags: ['bhxh', 'xml', 'đọc file', 'tờ khai'], external: false },
        { name: 'Công thức Excel', description: 'Kho công thức Excel thực tế cho công việc — tra cứu theo tình huống, danh mục, từ khóa', icon: 'fa-file-excel', categoryId: 'excel', url: 'tools/excel-formulas.html', tags: ['excel', 'công thức', 'hàm'], external: false },
        { name: 'Sửa tên file hàng loạt', description: 'Đổi tên nhiều file cùng lúc — theo mẫu hoặc sửa từng file, tải về ZIP', icon: 'fa-file-signature', categoryId: 'file', url: 'tools/rename-files.html', tags: ['rename', 'file', 'hàng loạt'], external: false },
        { name: 'Di chuyển file hàng loạt', description: 'Load folder, chọn file cần di chuyển, di chuyển hàng loạt cùng lúc', icon: 'fa-folder-tree', categoryId: 'file', url: 'tools/move-files.html', tags: ['move', 'file', 'folder', 'hàng loạt'], external: false },
        { name: 'Sinh mật khẩu PDF', description: 'Tạo mật khẩu ngẫu nhiên cho file PDF — chọn độ dài, copy hoặc xuất file txt', icon: 'fa-key', categoryId: 'file', url: 'tools/pdf-password.html', tags: ['password', 'pdf', 'mật khẩu', 'ngẫu nhiên'], external: false },
        { name: 'Tra cứu hóa đơn', description: 'Danh sách link tra cứu hóa đơn điện tử, biên lai — tìm kiếm nhanh theo tên, loại', icon: 'fa-file-invoice', categoryId: 'invoice', url: 'tools/invoice-lookup.html', tags: ['hóa đơn', 'invoice', 'link', 'tra cứu'], external: false },
        { name: 'Tính phân bổ tiền bảo hiểm', description: 'Tính mức đóng BHXH, BHYT, BHTN phân bổ theo NSDLD (21,5%) và NLD (10,5%)', icon: 'fa-calculator', categoryId: 'bhxh', url: 'tools/calculate-bhxh-allocation.html', tags: ['bhxh', 'bhyt', 'bhtn', 'bảo hiểm', 'phân bổ'], external: false },
        { name: 'Đọc mã QR & Barcode', description: 'Đọc mã QR, barcode từ ảnh hoặc camera — hiển thị nội dung text, copy hoặc xuất TXT', icon: 'fa-qrcode', categoryId: 'qr', url: 'tools/qr-barcode.html', tags: ['qr', 'barcode', 'quét mã', 'camera'], external: false },
        { name: 'Tổng hợp hóa đơn XML', description: 'Đọc nhiều file XML hóa đơn điện tử cùng lúc — trích xuất dữ liệu, xem trước và xuất Excel ngay trên trình duyệt', icon: 'fa-file-invoice', categoryId: 'invoice', url: 'tools/hoa-don-xml.html', tags: ['hóa đơn', 'xml', 'excel', 'xml hóa đơn'], external: false },
      ];

      const external = (catalog.external || []).map((e) => ({
        name: e.name,
        description: e.note || '',
        icon: e.icon || 'fa-arrow-up-right-from-square',
        url: e.url,
        tags: [],
        group: e.group,
        external: true,
      }));

      const localCategories = [
        { id: 'file', name: 'Xử lý file' },
        { id: 'excel', name: 'Bảng tính' },
        { id: 'bhxh', name: 'Bảo hiểm xã hội' },
        { id: 'invoice', name: 'Hóa đơn' },
        { id: 'qr', name: 'Mã hóa' },
      ];
      const categoryMap = new Map((catalog.categories || []).map((c) => [c.id, c]));
      localCategories.forEach((c) => {
        if (!categoryMap.has(c.id)) categoryMap.set(c.id, c);
      });

      const internalAll = [...internal, ...localTools];
      const sidebarCatalog = {
        tools: internalAll,
        categories: [...categoryMap.values()],
        external,
      };

      state.all = [...internalAll, ...external];
      render();
      renderSidebar(sidebarCatalog);
      bind();
    } catch (err) {
      console.error(err);
      const grid = $('tools-grid');
      if (grid) {
        grid.innerHTML = `<p class="nd-empty">
          <i class="fas fa-triangle-exclamation me-2" aria-hidden="true"></i>
          Không tải được danh sách công cụ. Vui lòng thử lại sau.
        </p>`;
      }
      const sub = $('tools-sub');
      if (sub) sub.textContent = 'Lỗi dữ liệu';

      const intHost = $('side-internal');
      if (intHost) intHost.innerHTML = '<span class="nd-chip nd-chip--muted">Không tải được</span>';
      const extHost = $('side-external');
      if (extHost) extHost.innerHTML = '<span class="nd-chip nd-chip--muted">Không tải được</span>';
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})();
