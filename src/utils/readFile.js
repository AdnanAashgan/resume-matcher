// Turn an uploaded PDF, DOCX or text file into plain text. Libraries load only when needed.

export async function readFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return readPdf(file);
  if (name.endsWith('.docx')) return readDocx(file);
  return file.text();
}

async function readPdf(file) {
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const { items } = await (await pdf.getPage(p)).getTextContent();
    // Rebuild lines from text items: a change in y position starts a new line.
    let y = null, line = '';
    for (const item of items) {
      const iy = Math.round(item.transform[5]);
      if (y !== null && Math.abs(iy - y) > 2) { lines.push(line); line = ''; }
      line += (line && !line.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
      y = iy;
      if (item.hasEOL) { lines.push(line); line = ''; y = null; }
    }
    if (line) lines.push(line);
  }
  return lines
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter((l, i, a) => l || a[i - 1])
    .join('\n');
}

async function readDocx(file) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value.replace(/\n{3,}/g, '\n\n');
}
