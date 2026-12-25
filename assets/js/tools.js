/**
 * tools.js — trang chủ: lưới công cụ + danh mục bên phải.
 * Dữ liệu: local arrays (không Supabase) — mỗi tool là một link HTML.
 */
(function () {
  'use strict';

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
    <a class="nd-chip" href="${chip.href}">
      ${chip.name}<span class="nd-chip-count">${chip.count}</span>
    </a>`;

  const cardHtml = (item) => {
    const ext = item.external;
    const tags = (item.tags || []).slice(0, 2);
    const meta = ext
      ? `<span class="nd-tool-domain">${hostOf(item.url)}</span>`
      : tags.map((t) => `<span class="nd-tool-tag">${t}</span>`).join(' ');

    return `
      <a class="nd-tool-card ${ext ? 'nd-tool-card--ext' : 'nd-tool-card--int'}"
         href="${item.url}"
         ${ext ? 'target="_blank" rel="noopener noreferrer"' : ''}>
        <span class="nd-tool-top">
          <span class="nd-tool-icon"><i class="fas ${item.icon}" aria-hidden="true"></i></span>
          <span class="nd-tool-badge ${ext ? 'nd-tool-badge--ext' : ''}">${ext ? 'Bên ngoài' : 'Nội bộ'}</span>
        </span>
        <h2 class="nd-tool-name">${item.name}</h2>
        <p class="nd-tool-desc">${item.description || ''}</p>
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
      ? state.all.filter((x) => {
          const haystack = [x.name, x.description, ...(x.tags || []), x.group || ''].join(' ');
          return haystack.toLowerCase().includes(q.toLowerCase());
        })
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
        ? `${filtered.length} kết quả cho "${q}"`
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
            href: list[0] ? list[0].url : '#cong-cu',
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
        href: `resources.html#lib-cat-${i}`,
      }));

      extHost.innerHTML = chips.length
        ? chips.map(chipHtml).join('')
        : emptyPanel('fa-book-open', 'Chưa có link ngoài.', 'resources.html', 'Mở tài nguyên', 'side-external-empty');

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

  // ════════════════════════════════════════════════════════════
  //  LOCAL DATA — nguồn sự thật cho grid công cụ + sidebar
  // ════════════════════════════════════════════════════════════
  const categories = [
    { id: 'file', name: 'Xử lý file' },
    { id: 'excel', name: 'Bảng tính' },
    { id: 'bhxh', name: 'Bảo hiểm xã hội' },
    { id: 'invoice', name: 'Hóa đơn' },
    { id: 'qr', name: 'Mã hóa' },
  ];

  const tools = [
    // ── Địa dư ──
    {
      name: 'Địa giới hành chính',
      description: 'Tra cứu thông tin hành chính Việt Nam — tỉnh, huyện, xã; xem cơ quan BHXH, thuế, hải quan',
      icon: 'fa-landmark',
      categoryId: 'invoice',
      url: 'tools/admin-divisions.html',
      tags: ['địa dư', 'hành chính', 'tỉnh', 'huyện', 'xã'],
      external: false,
    },
    // ── BHXH ──
    {
      name: 'Đọc XML BHXH',
      description: 'Đọc và trình bày file XML BHXH D02-TS, TK1-TS trực tiếp trên trình duyệt — xem thông tin dễ đọc, tìm kiếm, in hoặc lưu PDF',
      icon: 'fa-file-code',
      categoryId: 'bhxh',
      url: 'tools/read-bhxh-xml.html',
      tags: ['bhxh', 'xml', 'đọc file', 'tờ khai'],
      external: false,
    },
    {
      name: 'Tính phân bổ tiền bảo hiểm',
      description: 'Tính mức đóng BHXH, BHYT, BHTN phân bổ theo NSDLD (21,5%) và NLD (10,5%)',
      icon: 'fa-calculator',
      categoryId: 'bhxh',
      url: 'tools/calculate-bhxh-allocation.html',
      tags: ['bhxh', 'bhyt', 'bhtn', 'bảo hiểm', 'phân bổ'],
      external: false,
    },
    // ── Excel ──
    {
      name: 'Công thức Excel',
      description: 'Kho công thức Excel thực tế cho công việc — tra cứu theo tình huống, danh mục, từ khóa',
      icon: 'fa-file-excel',
      categoryId: 'excel',
      url: 'tools/excel-formulas.html',
      tags: ['excel', 'công thức', 'hàm'],
      external: false,
    },
    // ── File ──
    {
      name: 'Sửa tên file hàng loạt',
      description: 'Đổi tên nhiều file cùng lúc — theo mẫu hoặc sửa từng file, tải về ZIP',
      icon: 'fa-file-signature',
      categoryId: 'file',
      url: 'tools/rename-files.html',
      tags: ['rename', 'file', 'hàng loạt'],
      external: false,
    },
    {
      name: 'Di chuyển file hàng loạt',
      description: 'Load folder, chọn file cần di chuyển, di chuyển hàng loạt cùng lúc',
      icon: 'fa-folder-tree',
      categoryId: 'file',
      url: 'tools/move-files.html',
      tags: ['move', 'file', 'folder', 'hàng loạt'],
      external: false,
    },
    {
      name: 'Sinh mật khẩu PDF',
      description: 'Tạo mật khẩu ngẫu nhiên cho file PDF — chọn độ dài, copy hoặc xuất file txt',
      icon: 'fa-key',
      categoryId: 'file',
      url: 'tools/pdf-password.html',
      tags: ['password', 'pdf', 'mật khẩu', 'ngẫu nhiên'],
      external: false,
    },
    {
      name: 'Đọc file Markdown',
      description: 'Xem, định dạng và in file Markdown — chọn file, dán nội dung, hoặc tạo mẫu; xuất HTML, PDF qua in',
      icon: 'fa-file-lines',
      categoryId: 'file',
      url: 'tools/read-markdown.html',
      tags: ['markdown', 'md', 'đọc file', 'xem trước'],
      external: false,
    },
    // ── Hóa đơn ──
    {
      name: 'Tra cứu hóa đơn',
      description: 'Danh sách link tra cứu hóa đơn điện tử, biên lai — tìm kiếm nhanh theo tên, loại',
      icon: 'fa-file-invoice',
      categoryId: 'invoice',
      url: 'tools/invoice-lookup.html',
      tags: ['hóa đơn', 'invoice', 'link', 'tra cứu'],
      external: false,
    },
    {
      name: 'Tổng hợp hóa đơn XML',
      description: 'Đọc nhiều file XML hóa đơn điện tử cùng lúc — trích xuất dữ liệu, xem trước và xuất Excel ngay trên trình duyệt',
      icon: 'fa-file-invoice',
      categoryId: 'invoice',
      url: 'tools/hoa-don-xml.html',
      tags: ['hóa đơn', 'xml', 'excel', 'xml hóa đơn'],
      external: false,
    },
    // ── Mã hóa ──
    {
      name: 'Đọc mã QR & Barcode',
      description: 'Đọc mã QR, barcode từ ảnh hoặc camera — hiển thị nội dung text, copy hoặc xuất TXT',
      icon: 'fa-qrcode',
      categoryId: 'qr',
      url: 'tools/qr-barcode.html',
      tags: ['qr', 'barcode', 'quét mã', 'camera'],
      external: false,
    },
  ];

  const externalLinks = [
    {
      name: 'Tổng cục Thuế',
      description: 'Tra cứu hóa đơn điện tử trên cổng TTCT',
      url: 'https://tra.kiennang.gov.vn',
      group: 'Cơ quan',
      icon: 'fa-landmark',
      external: true,
    },
    {
      name: 'Cổng thông tin BHXH Việt Nam',
      description: 'Tra cứu thông tin BHXH, BHYT, BHTN',
      url: 'https://www.baohiemxahoc.gov.vn',
      group: 'Cơ quan',
      icon: 'fa-building',
      external: true,
    },
  ];

  const sidebarCatalog = { tools, categories, external: externalLinks };

  const init = () => {
    state.all = [...tools, ...externalLinks];
    render();
    renderSidebar(sidebarCatalog);
    bind();
  };

  document.addEventListener('DOMContentLoaded', init);
})();
