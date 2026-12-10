import { jsPDF } from 'jspdf';

function sanitizeFileSlug(input: string): string {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 36);
}

export function buildResumeFilename(candidateName: string, visaCode?: string): string {
  const nameSlug = sanitizeFileSlug(candidateName);
  const suffix = visaCode ? `_${visaCode.replace(/[^A-Z0-9]/gi, '')}` : '_H2';
  if (nameSlug) {
    return `Resume_${nameSlug}${suffix}.pdf`;
  }
  return `American_Resume${suffix}.pdf`;
}

function createResumePdfDocument(resumeText: string): jsPDF {
  // US Letter (8.5 x 11 in) — standard American resume format
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 52;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 54;

  const lines = resumeText.replace(/\r\n/g, '\n').split('\n');
  let y = 56;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 54;
    }
  };

  // Detect standard structured header (first 3 non-empty lines before blank line)
  const firstBlankIdx = lines.findIndex((l) => l.trim() === '');
  const headerLines =
    firstBlankIdx > 0 && firstBlankIdx <= 4
      ? lines.slice(0, firstBlankIdx).filter((l) => l.trim().length > 0)
      : [];
  const bodyLines = headerLines.length > 0 ? lines.slice(firstBlankIdx + 1) : lines;

  if (headerLines.length > 0) {
    // Line 1: Candidate Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // #0F172A
    const wrappedName = doc.splitTextToSize(headerLines[0].trim(), contentWidth);
    doc.text(wrappedName, marginX, y);
    y += wrappedName.length * 22;

    // Line 2: Location | Contact
    if (headerLines[1]) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105); // #475569
      const wrappedContact = doc.splitTextToSize(headerLines[1].trim(), contentWidth);
      doc.text(wrappedContact, marginX, y);
      y += wrappedContact.length * 14 + 2;
    }

    // Line 3+: Target Roles
    for (let i = 2; i < headerLines.length; i++) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(29, 78, 216); // #1D4ED8
      const wrappedRole = doc.splitTextToSize(headerLines[i].trim(), contentWidth);
      doc.text(wrappedRole, marginX, y);
      y += wrappedRole.length * 14;
    }

    // Header divider line
    y += 8;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.2);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;
  }

  // Body lines
  for (const rawLine of bodyLines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      y += 8;
      continue;
    }

    // Section heading detection (e.g., PROFESSIONAL SUMMARY, CORE QUALIFICATIONS & FIELD SKILLS)
    const isSectionHeader =
      trimmed.length <= 56 &&
      trimmed === trimmed.toUpperCase() &&
      /[A-Z]/.test(trimmed) &&
      !trimmed.startsWith('•') &&
      !trimmed.startsWith('-');

    if (isSectionHeader) {
      ensureSpace(32);
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(trimmed, marginX, y);
      y += 5;
      doc.setDrawColor(203, 213, 225); // #CBD5E1
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 15;
      continue;
    }

    // Bullet item detection
    if (trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const bulletText = trimmed.replace(/^[•\-*]\s*/, '');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59); // #1E293B
      const indent = 14;
      const wrapped = doc.splitTextToSize(bulletText, contentWidth - indent);
      ensureSpace(wrapped.length * 14.5 + 4);

      // Draw crisp bullet point
      doc.setFillColor(29, 78, 216);
      doc.circle(marginX + 4, y - 3.2, 1.8, 'F');
      doc.text(wrapped, marginX + indent, y);
      y += wrapped.length * 14.5 + 4;
      continue;
    }

    // Regular paragraph line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(trimmed, contentWidth);
    ensureSpace(wrapped.length * 15 + 4);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 15 + 4;
  }

  // Quiet footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Prepared with Rota H-2 · H-2A / H-2B Seasonal Candidate Profile', marginX, pageHeight - 28);

  return doc;
}

export function downloadResumePdf(
  resumeText: string,
  candidateName: string,
  visaCode?: string
): string {
  const filename = buildResumeFilename(candidateName, visaCode);
  const doc = createResumePdfDocument(resumeText);
  doc.save(filename);
  return filename;
}

export function generateResumePdfBase64(
  resumeText: string,
  candidateName: string,
  visaCode?: string
): { filename: string; base64: string } {
  const filename = buildResumeFilename(candidateName, visaCode);
  const doc = createResumePdfDocument(resumeText);
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] ?? '';
  return { filename, base64 };
}
