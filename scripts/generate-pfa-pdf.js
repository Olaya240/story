const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function mdToHtml(md) {
  const lines = md.split(/\r?\n/);
  let html = '';
  let inCodeBlock = false;
  let codeLang = '';
  let codeLines = [];
  let inTable = false;
  let tableRows = [];
  let inList = false;
  let listType = 'ul';

  function flushList() {
    if (inList) {
      html += `</${listType}>\n`;
      inList = false;
    }
  }

  function flushTable() {
    if (inTable && tableRows.length > 0) {
      html += '<div class="table-container"><table>\n';
      const headerRow = tableRows[0];
      html += '<thead><tr>\n';
      headerRow.forEach(cell => {
        html += `<th>${formatInline(cell)}</th>\n`;
      });
      html += '</tr></thead>\n<tbody>\n';

      for (let i = 1; i < tableRows.length; i++) {
        html += '<tr>\n';
        tableRows[i].forEach(cell => {
          html += `<td>${formatInline(cell)}</td>\n`;
        });
        html += '</tr>\n';
      }
      html += '</tbody></table></div>\n';
      inTable = false;
      tableRows = [];
    }
  }

  function formatInline(text) {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Page break directive
    if (line.includes('page-break-after: always') || line.includes('page-break-before: always')) {
      flushList();
      flushTable();
      html += '<div class="page-break"></div>\n';
      continue;
    }

    // Code block
    if (line.startsWith('```')) {
      flushList();
      flushTable();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = line.replace(/^```/, '').trim();
        codeLines = [];
      } else {
        inCodeBlock = false;
        const codeText = codeLines.join('\n')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        html += `<pre><code class="language-${codeLang}">${codeText}</code></pre>\n`;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Table rows
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      flushList();
      const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
      // Check if it's separator row (e.g. |---|---|)
      if (cells.every(c => /^:?-+:?$/.test(c))) {
        continue;
      }
      inTable = true;
      tableRows.push(cells);
      continue;
    } else {
      flushTable();
    }

    // Horizontal rule
    if (/^---{3,}$/.test(line.trim())) {
      flushList();
      html += '<hr />\n';
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      flushList();
      const quoteText = line.replace(/^>\s*/, '');
      html += `<blockquote>${formatInline(quoteText)}</blockquote>\n`;
      continue;
    }

    // Headings
    if (line.startsWith('# ')) {
      flushList();
      const h1Text = line.replace(/^#\s+/, '');
      html += `<h1 class="doc-h1">${formatInline(h1Text)}</h1>\n`;
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      const h2Text = line.replace(/^##\s+/, '');
      html += `<h2 class="doc-h2">${formatInline(h2Text)}</h2>\n`;
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      const h3Text = line.replace(/^###\s+/, '');
      html += `<h3 class="doc-h3">${formatInline(h3Text)}</h3>\n`;
      continue;
    }
    if (line.startsWith('#### ')) {
      flushList();
      const h4Text = line.replace(/^####\s+/, '');
      html += `<h4 class="doc-h4">${formatInline(h4Text)}</h4>\n`;
      continue;
    }

    // Unordered List
    if (/^(\*|-)\s+/.test(line)) {
      if (!inList || listType !== 'ul') {
        flushList();
        inList = true;
        listType = 'ul';
        html += '<ul>\n';
      }
      const itemText = line.replace(/^(\*|-)\s+/, '');
      html += `<li>${formatInline(itemText)}</li>\n`;
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(line)) {
      if (!inList || listType !== 'ol') {
        flushList();
        inList = true;
        listType = 'ol';
        html += '<ol>\n';
      }
      const itemText = line.replace(/^\d+\.\s+/, '');
      html += `<li>${formatInline(itemText)}</li>\n`;
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      flushList();
      continue;
    }

    // Regular paragraph
    flushList();
    html += `<p>${formatInline(line)}</p>\n`;
  }

  flushList();
  flushTable();

  return html;
}

function buildFullHtml(contentHtml) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Rapport PFA — Story Connect</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

    @page {
      size: A4;
      margin: 2.2cm 2cm 2.2cm 2cm;
      @bottom-right {
        content: counter(page);
        font-family: 'Inter', sans-serif;
        font-size: 9pt;
        color: #64748b;
      }
      @bottom-left {
        content: "Story Connect — Projet de Fin d'Année";
        font-family: 'Inter', sans-serif;
        font-size: 8.5pt;
        color: #94a3b8;
      }
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 10.5pt;
      line-height: 1.6;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }

    .page-break {
      page-break-after: always;
      break-after: page;
      height: 0;
      margin: 0;
      padding: 0;
    }

    h1, h2, h3, h4, h5 {
      color: #0f172a;
      font-weight: 700;
      page-break-after: avoid;
      break-after: avoid;
    }

    h1.doc-h1 {
      font-size: 19pt;
      color: #0f172a;
      border-bottom: 2.5px solid #C9A227;
      padding-bottom: 6px;
      margin-top: 28pt;
      margin-bottom: 14pt;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    h2.doc-h2 {
      font-size: 14.5pt;
      color: #1e293b;
      border-left: 4px solid #C9A227;
      padding-left: 10px;
      margin-top: 20pt;
      margin-bottom: 10pt;
    }

    h3.doc-h3 {
      font-size: 12pt;
      color: #334155;
      margin-top: 14pt;
      margin-bottom: 6pt;
    }

    h4.doc-h4 {
      font-size: 11pt;
      color: #475569;
      margin-top: 10pt;
      margin-bottom: 4pt;
    }

    p {
      margin-top: 0;
      margin-bottom: 8pt;
      text-align: justify;
    }

    strong {
      color: #0f172a;
      font-weight: 600;
    }

    em {
      font-style: italic;
      color: #475569;
    }

    blockquote {
      margin: 12pt 0;
      padding: 10pt 16pt;
      background: #f8fafc;
      border-left: 4px solid #C9A227;
      border-radius: 0 6px 6px 0;
      color: #334155;
      font-style: italic;
    }

    hr {
      border: none;
      height: 1px;
      background: #e2e8f0;
      margin: 16pt 0;
    }

    ul, ol {
      margin-top: 0;
      margin-bottom: 10pt;
      padding-left: 22px;
    }

    li {
      margin-bottom: 4pt;
      text-align: justify;
    }

    .table-container {
      margin: 14pt 0;
      width: 100%;
      overflow-x: auto;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5pt;
      margin-bottom: 8pt;
      background: #ffffff;
    }

    th {
      background-color: #0f172a;
      color: #ffffff;
      font-weight: 600;
      text-align: left;
      padding: 7pt 9pt;
      border: 1px solid #334155;
    }

    td {
      padding: 6pt 9pt;
      border: 1px solid #cbd5e1;
      vertical-align: top;
    }

    tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    code {
      font-family: 'JetBrains Mono', Consolas, Monaco, monospace;
      font-size: 8.5pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
    }

    pre {
      background-color: #0f172a;
      color: #f8fafc;
      padding: 12pt;
      border-radius: 6px;
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 8.5pt;
      line-height: 1.45;
      overflow-x: auto;
      margin: 12pt 0;
      border-left: 4px solid #C9A227;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    pre code {
      background: transparent;
      color: #f8fafc;
      border: none;
      padding: 0;
    }

    a {
      color: #C9A227;
      text-decoration: none;
    }

    /* Cover Page Framing */
    .cover-box {
      border: 3px double #C9A227;
      padding: 30pt 24pt;
      text-align: center;
      margin-top: 10pt;
      border-radius: 8px;
    }
  </style>
</head>
<body>
  ${contentHtml}
</body>
</html>`;
}

function generatePdf() {
  const mdPath = path.resolve('d:/story/docs/pfa/Story_Connect_PFA_Report.md');
  const htmlPath = path.resolve('d:/story/docs/pfa/Story_Connect_PFA_Report.html');
  const pdfPath = path.resolve('d:/story/docs/pfa/Story_Connect_PFA_Report.pdf');

  console.log('[1/3] Reading Markdown report:', mdPath);
  const mdContent = fs.readFileSync(mdPath, 'utf8');

  console.log('[2/3] Converting to high-fidelity academic HTML...');
  const bodyHtml = mdToHtml(mdContent);
  const fullHtml = buildFullHtml(bodyHtml);
  fs.writeFileSync(htmlPath, fullHtml, 'utf8');
  console.log('HTML saved at:', htmlPath);

  console.log('[3/3] Printing HTML to PDF via Microsoft Edge Headless...');
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const cmd = `"${edgePath}" --headless --disable-gpu --run-all-compositor-stages-before-draw --no-pdf-header-footer --print-to-pdf="${pdfPath}" "${htmlPath}"`;

  try {
    execSync(cmd, { stdio: 'inherit' });
    const stats = fs.statSync(pdfPath);
    console.log('✅ PDF successfully generated!');
    console.log(`File: ${pdfPath} (${(stats.size / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.error('Error during Edge PDF generation:', err);
  }
}

generatePdf();
