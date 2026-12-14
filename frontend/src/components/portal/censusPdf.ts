import type { jsPDF } from 'jspdf';
import type { CensusData } from '@/types';
import logoUrl from '@/assets/logo-NEUCA.jpeg';
import regularUrl from '@/assets/fonts/Figtree-Regular.ttf?url';
import boldUrl from '@/assets/fonts/Figtree-Bold.ttf?url';
import { censusAnswers, passportDaysLeft } from './censusFields';
import { censusStatusLabels, formatDate } from './labels';

type Rgb = [number, number, number];
const NAVY: Rgb = [27, 45, 80];
const BLUE: Rgb = [65, 101, 180];
const YELLOW: Rgb = [230, 172, 8];
const RED: Rgb = [221, 19, 19];
const INK: Rgb = [24, 35, 56];
const MUTED: Rgb = [100, 110, 128];
const LINE: Rgb = [224, 229, 237];
const SOFT: Rgb = [245, 247, 251];

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 16;
const CONTENT = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - 17;

const toBase64 = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Fichier introuvable : ${url}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
};

const stripe = (doc: jsPDF, y: number, height: number) => {
  [BLUE, YELLOW, RED].forEach((color, index) => {
    doc.setFillColor(...color);
    doc.rect((PAGE_WIDTH / 3) * index, y, PAGE_WIDTH / 3 + 0.2, height, 'F');
  });
};

const text = (doc: jsPDF, value: string | string[], x: number, y: number, size: number, color: Rgb, bold = false, align: 'left' | 'right' | 'center' = 'left') => {
  doc.setFont('Figtree', bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  doc.setTextColor(...color);
  doc.text(value, x, y, { align, lineHeightFactor: 1.25 });
};

const buildCensusPdf = async (census: CensusData) => {
  const [{ jsPDF: Pdf }, logo, regular, bold] = await Promise.all([import('jspdf'), toBase64(logoUrl), toBase64(regularUrl), toBase64(boldUrl)]);
  const doc = new Pdf({ unit: 'mm', format: 'a4' });
  doc.addFileToVFS('Figtree-Regular.ttf', regular);
  doc.addFont('Figtree-Regular.ttf', 'Figtree', 'normal');
  doc.addFileToVFS('Figtree-Bold.ttf', bold);
  doc.addFont('Figtree-Bold.ttf', 'Figtree', 'bold');

  const fullName = [census.first_name, census.last_name, census.post_name].filter(Boolean).join(' ');
  doc.setProperties({ title: `Fiche de recensement, ${fullName}`, author: 'Communauté congolaise NEUCA' });

  // Header
  stripe(doc, 0, 3);
  doc.setFillColor(...NAVY);
  doc.rect(0, 3, PAGE_WIDTH, 38, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(MARGIN + 15, 22, 15, 'F');
  doc.saveGraphicsState();
  doc.circle(MARGIN + 15, 22, 14.6, null);
  doc.clip();
  doc.discardPath();
  // The picture has wide white edges: enlarge it so the emblem fills the circle.
  doc.addImage(logo, 'JPEG', MARGIN + 15 - 22.5, 22 - 22.1, 45, 44.2);
  doc.restoreGraphicsState();
  text(doc, 'Fiche de recensement', 54, 20.5, 23, [255, 255, 255], true);
  text(doc, 'Communauté congolaise de Near East University', 54, 28.5, 11, [214, 222, 236]);
  text(doc, 'Chypre du Nord', 54, 34, 11, [214, 222, 236]);

  // Person
  const nameLines = doc.setFont('Figtree', 'bold').setFontSize(19).splitTextToSize(fullName, CONTENT - 52) as string[];
  text(doc, nameLines, MARGIN, 54, 19, INK, true);
  const personBottom = 54 + (nameLines.length - 1) * 8.4;
  text(doc, [censusStatusLabels[census.status] ?? census.status, census.city_of_residence].filter(Boolean).join(', '), MARGIN, personBottom + 7, 11, MUTED);
  if (census.id) text(doc, `Fiche n° ${String(census.id).padStart(4, '0')}`, PAGE_WIDTH - MARGIN, 53, 11, INK, true, 'right');
  if (census.submitted_at) text(doc, `Envoyée le ${formatDate(census.submitted_at)}`, PAGE_WIDTH - MARGIN, 59, 9.5, MUTED, false, 'right');

  // Passport summary
  let y = personBottom + 12;
  const days = passportDaysLeft(census.passport_expiration_date);
  doc.setFillColor(...SOFT);
  doc.roundedRect(MARGIN, y, CONTENT, 18, 2.5, 2.5, 'F');
  text(doc, 'Expiration du passeport', MARGIN + 6, y + 7, 9.5, MUTED);
  text(doc, formatDate(census.passport_expiration_date), MARGIN + 6, y + 13.2, 13, INK, true);
  if (days !== null) {
    const color = days <= 0 ? RED : days <= 183 ? [160, 98, 0] as Rgb : NAVY;
    text(doc, days <= 0 ? 'Passeport expiré' : `${days} ${days === 1 ? 'jour restant' : 'jours restants'}`, PAGE_WIDTH - MARGIN - 6, y + 11, 13, color, true, 'right');
  }
  y += 26;

  const newPage = () => {
    doc.addPage();
    stripe(doc, 0, 3);
    y = 18;
  };

  // Answers, three per row
  const columnWidth = CONTENT / 3;
  censusAnswers(census).forEach((section) => {
    const answers = section.answers.map(({ label, value }) => ({ label, value: value || 'Non renseigné', given: Boolean(value) }));
    const rows: Array<Array<{ labelLines: string[]; valueLines: string[]; given: boolean }>> = [];
    for (let index = 0; index < answers.length; index += 3) {
      rows.push(answers.slice(index, index + 3).map(({ label, value, given }) => ({
        labelLines: doc.setFont('Figtree', 'normal').setFontSize(8.5).splitTextToSize(label, columnWidth - 5),
        valueLines: doc.setFont('Figtree', given ? 'bold' : 'normal').setFontSize(10.5).splitTextToSize(value, columnWidth - 5),
        given,
      })));
    }
    const rowHeight = (row: typeof rows[number]) => Math.max(...row.map((cell) => cell.labelLines.length * 3.8 + cell.valueLines.length * 4.7)) + 3;

    if (y + 10 + rowHeight(rows[0]) > BOTTOM) newPage();
    text(doc, section.title, MARGIN, y, 13, NAVY, true);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y + 2.6, PAGE_WIDTH - MARGIN, y + 2.6);
    y += 8.6;
    rows.forEach((row) => {
      if (y + rowHeight(row) > BOTTOM) newPage();
      row.forEach((cell, column) => {
        const x = MARGIN + column * columnWidth;
        text(doc, cell.labelLines, x, y, 8.5, MUTED);
        text(doc, cell.valueLines, x, y + cell.labelLines.length * 3.8 + 0.9, 10.5, cell.given ? INK : MUTED, cell.given);
      });
      y += rowHeight(row);
    });
    y += 3.4;
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.line(MARGIN, PAGE_HEIGHT - 15, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 15);
    text(doc, `Document personnel, créé le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`, MARGIN, PAGE_HEIGHT - 9.5, 8.5, MUTED);
    text(doc, `Page ${page} sur ${pages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 9.5, 8.5, MUTED, false, 'right');
    stripe(doc, PAGE_HEIGHT - 3, 3);
  }
  return doc;
};

const fileName = (census: CensusData) =>
  `Recensement-NEUCA-${census.first_name}-${census.last_name}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf';

export const downloadCensusPdf = async (census: CensusData) => {
  (await buildCensusPdf(census)).save(fileName(census));
};

/** Opens the PDF with the print dialog. The tab is opened first, otherwise browsers block it. */
export const printCensusPdf = async (census: CensusData) => {
  const tab = window.open('', '_blank');
  try {
    const doc = await buildCensusPdf(census);
    if (!tab) {
      doc.save(fileName(census));
      return;
    }
    doc.autoPrint();
    tab.location.href = String(doc.output('bloburl'));
  } catch (error) {
    tab?.close();
    throw error;
  }
};
