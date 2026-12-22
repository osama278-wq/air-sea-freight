import { strFromU8, unzipSync } from 'fflate';
import { formatFileSize } from './freight';

export const MAX_FILES = 3;
export const MAX_TOTAL_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB for all files together
export const MAX_DOCUMENT_TEXT_CHARS = 300_000;
export const ACCEPTED_FILE_TYPES =
  '.pdf,.xlsx,.docx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export type DocumentKind = 'pdf' | 'xlsx' | 'docx';
type FileInfo = Pick<File, 'name' | 'size' | 'type'>;

const MIME_KINDS: Record<string, DocumentKind> = {
  'application/pdf': 'pdf',
  'application/x-pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

export function getDocumentKind(file: Pick<File, 'name' | 'type'>): DocumentKind | null {
  const extension = /\.([a-z0-9]+)$/i.exec(file.name || '')?.[1].toLowerCase();
  if (extension === 'pdf' || extension === 'xlsx' || extension === 'docx') return extension;
  return MIME_KINDS[file.type] ?? null;
}

function validateFile(file: FileInfo): string | null {
  if (!getDocumentKind(file)) {
    if (/\.(xls|xlsm|xlsb)$/i.test(file.name)) {
      return `"${file.name}": please save it as .xlsx in Excel, then add it again.`;
    }
    if (/\.doc$/i.test(file.name)) {
      return `"${file.name}": please save it as .docx in Word, then add it again.`;
    }
    return `"${file.name}": only PDF, XLSX and DOCX files are accepted.`;
  }
  if (file.size <= 0) return `"${file.name}" is empty.`;
  return null;
}

/** Adds files to the selection, keeping every valid one and explaining each one refused. */
export function addFiles<T extends FileInfo>(
  current: T[],
  incoming: T[]
): { files: T[]; errors: string[] } {
  const files = [...current];
  const errors: string[] = [];

  for (const file of incoming) {
    const problem = validateFile(file);
    if (problem) {
      errors.push(problem);
    } else if (files.some((f) => f.name === file.name && f.size === file.size)) {
      errors.push(`"${file.name}" is already added.`);
    } else if (files.length >= MAX_FILES) {
      errors.push(`"${file.name}" was not added: the limit is ${MAX_FILES} files.`);
    } else {
      const total = files.reduce((sum, f) => sum + f.size, file.size);
      if (total > MAX_TOTAL_SIZE_BYTES) {
        errors.push(
          `"${file.name}" was not added: the total would be ${formatFileSize(total)} (limit 20 MB).`
        );
      } else {
        files.push(file);
      }
    }
  }

  return { files, errors };
}

export function validateFiles(files: FileInfo[]): string | null {
  if (files.length === 0) return 'Please attach at least one purchase order document.';
  return addFiles([], files).errors[0] ?? null;
}

// ---------------------------------------------------------------------------
// Excel
// ---------------------------------------------------------------------------

type CellValue = string | number | boolean | Date | null | undefined | object;

function cellToText(value: CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const iso = value.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 16).replace('T', ' ');
  }
  return String(value).replace(/\s+/g, ' ').trim();
}

export function sheetsToText(sheets: { sheet: string; data: CellValue[][] }[]): string {
  return sheets
    .map(({ sheet, data }) => {
      const rows = data
        .map((row) => row.map(cellToText))
        .filter((row) => row.some(Boolean))
        .map((row) => row.join(' | ').replace(/( \| )+$/, ''));
      return rows.length > 0 ? `[Sheet: ${sheet}]\n${rows.join('\n')}` : '';
    })
    .filter(Boolean)
    .join('\n\n');
}

async function readXlsx(buffer: ArrayBuffer): Promise<string> {
  // Loaded on demand so PDF-only users never download the Excel reader
  const { default: readExcelFile } = await import('read-excel-file/universal-single-thread');
  return sheetsToText(await readExcelFile(buffer));
}

// ---------------------------------------------------------------------------
// Word
// ---------------------------------------------------------------------------

/** Text of a paragraph-level node. Deleted tracked changes (w:delText) are ignored. */
function inlineText(node: Element): string {
  let text = '';
  for (const child of Array.from(node.children)) {
    switch (child.localName) {
      case 't':
        text += child.textContent ?? '';
        break;
      case 'tab':
        text += ' ';
        break;
      case 'br':
      case 'cr':
        text += '\n';
        break;
      case 'pPr':
      case 'rPr':
      case 'Fallback': // duplicate copy of a text box for old Word versions
        break;
      case 'txbxContent':
        text += `\n${blocksToLines(child).join('\n')}\n`;
        break;
      default:
        text += inlineText(child);
    }
  }
  return text;
}

function blocksToLines(container: Element): string[] {
  const lines: string[] = [];
  for (const block of Array.from(container.children)) {
    if (block.localName === 'p') {
      const text = inlineText(block).trim();
      if (text) lines.push(text);
    } else if (block.localName === 'tr') {
      const cells = tableCells(block).map((cell) =>
        blocksToLines(cell).join(' ').replace(/\s+/g, ' ').trim()
      );
      if (cells.some(Boolean)) lines.push(cells.join(' | '));
    } else {
      // tables, content controls, tracked insertions and other wrappers
      lines.push(...blocksToLines(block));
    }
  }
  return lines;
}

function tableCells(row: Element): Element[] {
  return Array.from(row.children).flatMap((child) =>
    child.localName === 'tc' ? [child] : tableCells(child)
  );
}

function readDocx(buffer: ArrayBuffer): string {
  // Headers and footers matter: PO numbers and supplier names often live in the letterhead
  const wanted = /^word\/(document|header\d*|footer\d*|footnotes)\.xml$/;
  const parts = unzipSync(new Uint8Array(buffer), { filter: (f) => wanted.test(f.name) });
  if (!parts['word/document.xml']) throw new Error('Not a Word document');

  const readPart = (name: string): string => {
    const xml = new DOMParser().parseFromString(strFromU8(parts[name]), 'application/xml');
    if (xml.getElementsByTagName('parsererror').length > 0) throw new Error('Invalid XML');
    const root = xml.documentElement;
    return blocksToLines(root).join('\n');
  };

  const readGroup = (prefix: string): string[] => [
    ...new Set(
      Object.keys(parts)
        .filter((name) => name.startsWith(`word/${prefix}`))
        .sort()
        .map(readPart)
        .filter(Boolean)
    ),
  ];

  const sections: string[] = [];
  const headers = readGroup('header');
  const body = readPart('word/document.xml');
  const footers = [...readGroup('footnotes'), ...readGroup('footer')];
  if (headers.length) sections.push(`[Page header]\n${headers.join('\n')}`);
  if (body) sections.push(`[Document body]\n${body}`);
  if (footers.length) sections.push(`[Page footer and notes]\n${footers.join('\n')}`);
  return sections.join('\n\n');
}

// ---------------------------------------------------------------------------
// Request payload
// ---------------------------------------------------------------------------

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, i) => bytes[i] === byte);
}

async function readDocument(file: File, kind: DocumentKind): Promise<string> {
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new Error(`"${file.name}" can no longer be read. Remove it and add it again.`);
  }
  const head = new Uint8Array(buffer.slice(0, 1024));

  if (kind === 'pdf') {
    if (!strFromU8(head, true).includes('%PDF-')) {
      throw new Error(`"${file.name}" is not a valid PDF file.`);
    }
    return '';
  }

  // Password-protected Office files are wrapped in the old OLE container
  if (startsWith(head, [0xd0, 0xcf, 0x11, 0xe0])) {
    throw new Error(
      `"${file.name}" is password-protected or in an old Office format. Save an unprotected .${kind} copy and add it again.`
    );
  }

  let text: string;
  try {
    text = kind === 'xlsx' ? await readXlsx(buffer) : readDocx(buffer);
  } catch {
    throw new Error(`"${file.name}" could not be read. It may be damaged; try saving it as PDF.`);
  }
  if (!text.trim()) {
    throw new Error(
      `"${file.name}" has no readable text (it may contain only images). Save it as PDF and add it again.`
    );
  }
  return text;
}

/**
 * Builds the file part of the webhook request:
 *   po, po2, po3  - PDF files, unchanged (one PDF is sent exactly as before)
 *   documentText  - text of all Excel and Word files, tables kept as "a | b | c" rows
 *   fileCount     - number of files selected
 *   filesMeta     - JSON list of { name, type, field }
 */
export async function appendDocuments(formData: FormData, files: File[]): Promise<void> {
  const texts: string[] = [];
  const meta: { name: string; type: DocumentKind; field: string }[] = [];
  let pdfCount = 0;

  for (const file of files) {
    const kind = getDocumentKind(file);
    if (!kind) throw new Error(`"${file.name}": only PDF, XLSX and DOCX files are accepted.`);

    const text = await readDocument(file, kind);
    if (kind === 'pdf') {
      pdfCount += 1;
      const field = pdfCount === 1 ? 'po' : `po${pdfCount}`;
      formData.append(field, file);
      meta.push({ name: file.name, type: kind, field });
    } else {
      texts.push(`===== FILE: ${file.name} =====\n${text}`);
      meta.push({ name: file.name, type: kind, field: 'documentText' });
    }
  }

  const documentText = texts.join('\n\n');
  if (documentText.length > MAX_DOCUMENT_TEXT_CHARS) {
    throw new Error(
      'The Excel and Word files contain too much text to analyse reliably. Keep only the purchase order sheets or pages and try again.'
    );
  }

  formData.append('documentText', documentText);
  formData.append('fileCount', String(files.length));
  formData.append('filesMeta', JSON.stringify(meta));
}
