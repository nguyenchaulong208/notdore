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

    // Code blocks: collect them first, then replace with placeholders
    // This prevents the line-by-line parser from breaking up the code content
    const codeBlocks = [];
    let codeIdx = 0;
    const CODE_PLACEHOLDER = `__CODEBLOCK_${codeIdx}__`;

    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const placeholder = `{{CODEBLOCK_${codeIdx}}}`;
      codeBlocks.push({ lang, content: code.trim() });
      codeIdx++;
      return placeholder;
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
    let blockquoteContent = '';

    const closeList = () => {
      if (inOrdered) result += '</ol>';
      else if (inList) result += '</ul>';
      inList = false;
      inOrdered = false;
    };

    const closeBlockquote = () => {
      if (inBlockquote && blockquoteContent.trim()) {
        result += `<blockquote>${blockquoteContent}</blockquote>`;
      }
      inBlockquote = false;
      blockquoteContent = '';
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

      // Skip placeholder lines (they're just markers)
      if (/^\{\{CODEBLOCK_\d+\}\}$/.test(line.trim())) {
        // Just a placeholder, will be restored later
        result += line;
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        closeList();
        closeBlockquote();
        closeTable();
        continue;
      }

      // Horizontal rule (trailing dashes, exactly 3+)
      if (/^[\s]*-{3,}[\s]*$/.test(line)) {
        closeList(); closeBlockquote(); closeTable();
        result += '<hr>'; continue;
      }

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
        inBlockquote = true;
        // Collect all blockquote lines, then parse inline at end
        let bqLine = line.slice(2);
        // Look ahead for continuation lines (starting with >)
        while (i + 1 < lines.length) {
          const nextLine = lines[i + 1];
          if (nextLine.startsWith('> ')) {
            bqLine += '\n' + nextLine.slice(2);
            i++;
          } else {
            break;
          }
        }
        blockquoteContent += `<p>${inline(bqLine)}</p>`;
        continue;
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
        // Always slice first and last (handles | headers and bare headers)
        const cells = line.split('|').slice(1, -1).map(c => c.trim());
        if (!tableHeaders) {
          tableHeaders = cells.map(c => `<th>${inline(c)}</th>`).join('');
          const headerCount = cells.length;
          continue;
        }
        if (line.includes('---')) continue; // separator row
        // Pad row to match header column count
        while (cells.length < headerCount) cells.push('');
        const rowCells = cells.map(c => `<td>${inline(c)}</td>`).join('');
        tableRows += `<tr>${rowCells}</tr>`;
        continue;
      } else if (inTable) {
        closeTable();
      }

      // Paragraph
      closeBlockquote(); closeTable();
      result += `<p>${inline(line)}</p>`;
    }

    closeList();
    closeBlockquote();
    closeTable();

    // Restore code block placeholders to actual HTML
    for (let i = 0; i < codeBlocks.length; i++) {
      const cb = codeBlocks[i];
      const placeholder = `{{CODEBLOCK_${i}}}`;
      const codeHtml = `<pre><code class="language-${cb.lang}">${escapeHtml(cb.content)}</code></pre>`;
      result = result.replace(placeholder, codeHtml);
    }

    return result || '<p class="nd-empty">Không có nội dung.</p>';
  }

  /* ── Inline parser: escape HTML đầu, parse markdown sau ────────── */

  function inlineRaw(text) {
    // Escape HTML entities trước (ngăn XSS)
    text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Inline code (phải trước bold/italic để tránh conflict)
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold + Italic (***text***) — dùng \*\*\* để tránh conflict với \*\*
    // Lưu ý: ***text*** sẽ match ** + * + ** → <strong>*text*</strong>
    // Không hỗ trợ ***text*** chuẩn (chỉ hỗ trợ **text** cho bold)
    text = text.replace(/___(.+)___/g, '<strong><em>$1</em></strong>');

    // Bold (**text**)
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+)__/g, '<strong>$1</strong>');

    // Italic (*text*)
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    text = text.replace(/_(.+?)_/g, '<em>$1</em>');

    // Strikethrough (~text~)
    text = text.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // Links [text](url)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // Images ![alt](url)
    text = text.replace(/\!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="nd-img-fluid">');

    // Line breaks (hai spaces ở cuối dòng)
    text = text.replace(/  $/, '<br>');

    return text;
  }

  function inline(text) {
    return inlineRaw(text);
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
