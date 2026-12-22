/**
 * read-markdown.js — Đọc & hiển thị file Markdown với định dạng HTML cơ bản.
 * Xử lý hoàn toàn client-side, không gửi dữ liệu lên máy chủ.
 * Hỗ trợ: tiêu đề, in đậm, in nghiêng, danh sách, liên kết, ảnh,
 *          khối code, blockquote, bảng cơ bản, ngắt dòng.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const els = {
    dropzone: $('md-dropzone'),
    fileInput: $('md-file-input'),
    fileStatus: $('md-file-status'),
    textarea: $('md-textarea'),
    parseBtn: $('md-parse-btn'),
    sampleBtn: $('md-sample-btn'),
    previewWrap: $('md-preview-wrap'),
    preview: $('md-preview'),
    copyBtn: $('md-copy-btn'),
    printBtn: $('md-print-btn'),
  };

  /* ── Markdown parser ──────────────────────────────────────────────── */

  function parseMarkdown(md) {
    if (!md || !md.trim()) return '<p class="nd-empty"><i class="fas fa-file me-2"></i>Chưa có nội dung.</p>';

    // Chuẩn hóa line endings
    let html = md.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Code blocks (fenced with ```)
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      return `<pre><code class="language-${lang}">${escapeHtml(code.trim())}</code></pre>`;
    });

    // Xử lý từng dòng
    const lines = html.split('\n');
    let result = '';
    let inList = false;
    let inOrdered = false;
    let inBlockquote = false;
    let inTable = false;
    let tableRows = '';
    let tableHeaders = '';

    const closeList = () => {
      if (inOrdered) result += '</ol>';
      else if (inList) result += '</ul>';
      inList = false;
      inOrdered = false;
    };

    const closeBlockquote = () => {
      if (inBlockquote) result += '</blockquote>';
      inBlockquote = false;
    };

    const closeTable = () => {
      if (inTable) {
        result += `<table class="nd-table"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table>`;
        inTable = false;
        tableRows = '';
        tableHeaders = '';
      }
    };

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      // Empty line
      if (line.trim() === '') {
        closeList();
        closeBlockquote();
        closeTable();
        if (result) result += '<br>';
        continue;
      }

      // Code block already handled
      if (line.startsWith('```')) continue;

      // Headers
      if (line.startsWith('###### ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h6>${inline(line.slice(7))}</h6>`; continue;
      }
      if (line.startsWith('##### ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h5>${inline(line.slice(6))}</h5>`; continue;
      }
      if (line.startsWith('#### ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h4>${inline(line.slice(5))}</h4>`; continue;
      }
      if (line.startsWith('### ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h3>${inline(line.slice(4))}</h3>`; continue;
      }
      if (line.startsWith('## ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h2>${inline(line.slice(3))}</h2>`; continue;
      }
      if (line.startsWith('# ')) {
        closeList(); closeBlockquote(); closeTable();
        result += `<h1>${inline(line.slice(2))}</h1>`; continue;
      }

      // Blockquote
      if (line.startsWith('> ')) {
        closeList(); closeTable();
        if (!inBlockquote) {
          result += '<blockquote>';
          inBlockquote = true;
        }
        result += `<p>${inline(line.slice(2))}</p>`; continue;
      } else if (inBlockquote) {
        closeBlockquote();
      }

      // Unordered list
      if (/^[\s]*[-*]\s/.test(line)) {
        closeBlockquote(); closeTable();
        if (!inList || inOrdered) closeList();
        if (!inList) {
          result += '<ul>';
          inList = true;
          inOrdered = false;
        }
        result += `<li>${inline(line.replace(/^[\s]*[-*]\s/, ''))}</li>`; continue;
      }

      // Ordered list
      if (/^[\s]*\d+\.\s/.test(line)) {
        closeBlockquote(); closeTable();
        if (!inList || !inOrdered) closeList();
        if (!inList) {
          result += '<ol>';
          inList = true;
          inOrdered = true;
        }
        result += `<li>${inline(line.replace(/^[\s]*\d+\.\s/, ''))}</li>`; continue;
      }

      if (inList) closeList();

      // Table
      if (line.trim().startsWith('|')) {
        closeBlockquote(); closeList();
        inTable = true;
        const cells = line.split('|').filter(c => c.trim()).slice(1, -1);
        if (!tableHeaders) {
          tableHeaders = cells.map(c => `<th>${inline(c.trim())}</th>`).join('');
          continue;
        }
        if (line.includes('---')) continue; // separator row
        const rowCells = cells.map(c => `<td>${inline(c.trim())}</td>`).join('');
        tableRows += `<tr>${rowCells}</tr>`;
        continue;
      } else if (inTable) {
        closeTable();
      }

      // Horizontal rule
      if (/^[\s]*[-*_][\s]*[-*_][\s]*[-*_]/.test(line)) {
        closeList(); closeBlockquote(); closeTable();
        result += '<hr>'; continue;
      }

      // Paragraph
      closeList(); closeBlockquote(); closeTable();
      result += `<p>${inline(line)}</p>`;
    }

    closeList();
    closeBlockquote();
    closeTable();

    return result || '<p class="nd-empty">Không có nội dung.</p>';
  }

  function inline(text) {
    // Escape HTML
    text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold + Italic
    text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/___(.+)___/g, '<strong><em>$1</em></strong>');

    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+)__/g, '<strong>$1</strong>');

    // Italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    text = text.replace(/_(.+?)_/g, '<em>$1</em>');

    // Strikethrough
    text = text.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // Images
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="nd-img-fluid">');

    // Line breaks
    text = text.replace(/  $/, '<br>');

    return text;
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── Sample markdown ──────────────────────────────────────────────── */

  const sampleMD = `# Tiêu đề mẫu

## Tiêu đề phụ

Đây là đoạn văn bản **in đậm**, *in nghiêng*, và ~~gạch ngang~~.

### Danh sách

- Mục 1
- Mục 2
  - Mục con 2.1
  - Mục con 2.2

1. Mục có số
2. Mục có số

### Liên kết và ảnh

[NotDore](https://www.notdore.io.vn)

### Khối mã

\`\`\`javascript
console.log('Hello Markdown!');
\`\`\`

### Blockquote

> Đây là khối trích dẫn.
> Dùng để nhấn mạnh nội dung quan trọng.

### Bảng

| Cột 1 | Cột 2 | Cột 3 |
|-------|-------|-------|
| Giá trị A | Giá trị B | Giá trị C |
| Dữ liệu 1 | Dữ liệu 2 | Dữ liệu 3 |
`;

  /* ── File handling ────────────────────────────────────────────────── */

  function handleFile(file) {
    if (!file) return;
    els.fileStatus.textContent = `Đã chọn: ${file.name} (${formatBytes(file.size)})`;
    const reader = new FileReader();
    reader.onload = (e) => {
      els.textarea.value = e.target.result;
      els.fileInput.style.display = 'none';
    };
    reader.readAsText(file);
  }

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /* ── Render ───────────────────────────────────────────────────────── */

  function render() {
    const md = els.textarea.value;
    const html = parseMarkdown(md);
    els.preview.innerHTML = html;
    els.previewWrap.classList.remove('is-hidden');
    els.previewWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── Events ───────────────────────────────────────────────────────── */

  // File dropzone
  els.dropzone.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

  ['dragenter', 'dragover'].forEach(evt => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.style.borderColor = 'var(--accent-purple)';
    });
  });
  ['dragleave', 'drop'].forEach(evt => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.style.borderColor = '';
    });
  });
  els.dropzone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length) handleFile(files[0]);
  });

  // Parse button
  els.parseBtn.addEventListener('click', render);

  // Sample button
  els.sampleBtn.addEventListener('click', () => {
    els.textarea.value = sampleMD;
    render();
  });

  // Copy HTML
  els.copyBtn.addEventListener('click', () => {
    const html = els.preview.innerHTML;
    navigator.clipboard.writeText(html).then(() => {
      els.copyBtn.innerHTML = '<i class="fas fa-check me-1"></i> Đã copy!';
      setTimeout(() => {
        els.copyBtn.innerHTML = '<i class="fas fa-copy me-1"></i> Copy HTML';
      }, 2000);
    });
  });

  // Print
  els.printBtn.addEventListener('click', () => {
    const win = window.open('', '_blank');
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head><title>Markdown Print</title>
      <style>
        body { font-family: sans-serif; max-width: 800px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; }
        pre { background: #f5f5f5; padding: 1rem; overflow-x: auto; }
        code { background: #f5f5f5; padding: 0.2rem 0.4rem; }
        table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
        th, td { border: 1px solid #ddd; padding: 0.5rem; text-align: left; }
        blockquote { border-left: 4px solid #ddd; padding-left: 1rem; color: #666; }
        img { max-width: 100%; height: auto; }
        hr { border: none; border-top: 1px solid #ddd; }
        @media print { body { margin: 0; } }
      </style></head>
      <body>${els.preview.innerHTML}</body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  });

})();
