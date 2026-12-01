'use client';

import type { jsPDF as JsPDFInstance } from 'jspdf';
import { BrandSettings, Vendor, Venue } from '@/lib/twd-types';

const PALETTE = {
  ivory: [251, 247, 240] as const,
  champagne: [243, 235, 224] as const,
  whiteCard: [255, 253, 249] as const,
  espresso: [30, 22, 20] as const,
  muted: [92, 79, 71] as const,
  crimson: [158, 27, 36] as const,
  gold: [197, 155, 39] as const,
};

function sanitizePdfFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'proposal'
  );
}

function formatPdfLakhs(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `Rs. ${cr.toFixed(cr % 1 === 0 ? 1 : 2)} Cr`;
  }
  return `Rs. ${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} Lakhs`;
}

function formatPdfINR(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

function formatBrandContactPhone(brand: BrandSettings): string {
  const digits = brand.whatsappNumber?.replace(/\D/g, '') || '';
  return digits ? `+${digits}` : '+91 98712 11995';
}

async function loadBrandLogoDataUrl(
  brand: BrandSettings
): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  if (brand.logoDataUrl && brand.logoDataUrl.startsWith('data:image/')) {
    return brand.logoDataUrl;
  }
  try {
    const res = await fetch('/favicon.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function applyRoyalPageChrome(
  doc: JsPDFInstance,
  brand: BrandSettings,
  documentLabel: string,
  logoDataUrl?: string | null
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Ivory background canvas
  doc.setFillColor(PALETTE.ivory[0], PALETTE.ivory[1], PALETTE.ivory[2]);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Double antique gold editorial frame
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  doc.setLineWidth(0.2);
  doc.rect(12.5, 12.5, pageWidth - 25, pageHeight - 25);

  // Champagne header band
  doc.setFillColor(
    PALETTE.champagne[0],
    PALETTE.champagne[1],
    PALETTE.champagne[2]
  );
  doc.rect(12.5, 12.5, pageWidth - 25, 32, 'F');

  let textX = 20;
  if (logoDataUrl) {
    try {
      const format = logoDataUrl.includes('image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(logoDataUrl, format, 18, 16.5, 22, 22);
      textX = 44;
    } catch {
      textX = 20;
    }
  }

  // Brand Title & Tagline
  const companyTitle = (brand.companyName || 'The Wedding Dreams').toUpperCase();
  const tagline = brand.tagline || 'A complete event solution';

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(companyTitle, textX, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(tagline, textX, 32.5);

  // Right-aligned Document Type label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.text(documentLabel.toUpperCase(), pageWidth - 20, 27, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `Issued: ${new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    pageWidth - 20,
    33,
    { align: 'right' }
  );

  // Crimson & Gold header rule
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.6);
  doc.line(12.5, 44.5, pageWidth - 12.5, 44.5);

  return 56;
}

function applyRoyalPageFooter(doc: JsPDFInstance, brand: BrandSettings) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contactPhone = formatBrandContactPhone(brand);

  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.3);
  doc.line(20, pageHeight - 24, pageWidth - 20, pageHeight - 24);

  doc.setFont('times', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(
    `${brand.companyName || 'The Wedding Dreams'} — ${brand.tagline || 'A complete event solution'}`,
    20,
    pageHeight - 18.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `1/202/35, Sadar Bazar Road, Delhi Cantt, New Delhi – 110010 · ${contactPhone} · theweddingdreams2004@gmail.com`,
    20,
    pageHeight - 14
  );

  doc.text(
    `Prepared ${new Date().toLocaleDateString('en-IN')}`,
    pageWidth - 20,
    pageHeight - 14,
    { align: 'right' }
  );
}

function ensureSpace(
  doc: JsPDFInstance,
  y: number,
  neededHeight: number,
  brand: BrandSettings,
  documentLabel: string
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + neededHeight <= pageHeight - 30) {
    return y;
  }
  applyRoyalPageFooter(doc, brand);
  doc.addPage();
  return applyRoyalPageChrome(doc, brand, documentLabel);
}

export interface BudgetProposalPDFInput {
  totalBudgetLakhs: number;
  perGuestINR?: number;
  guestCount: number;
  duration: string;
  theme: string;
  destination?: string;
  venueType?: string;
  decorTier?: string;
  nights?: number;
  vendorsNeeded?: string[];
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  selectedFunctions: string[];
  breakdown: {
    label: string;
    sharePercent: number;
    amountLakhs: number;
  }[];
  brand: BrandSettings;
}

export async function exportBudgetProposalPDF(
  input: BudgetProposalPDFInput
): Promise<void> {
  if (typeof window === 'undefined') return;

  const [{ jsPDF }, logoDataUrl] = await Promise.all([
    import('jspdf'),
    loadBrandLogoDataUrl(input.brand),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = applyRoyalPageChrome(
    doc,
    input.brand,
    'Wedding Budget Proposal',
    logoDataUrl
  );

  // Proposal Headline
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text('Bespoke Wedding Budget Blueprint', 20, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  const preparedLine = input.clientName
    ? `Prepared exclusively for ${input.clientName}${input.clientPhone ? ` (${input.clientPhone})` : ''}${input.clientEmail ? ` · ${input.clientEmail}` : ''}`
    : 'Prepared for private planning review across venues, architectural decor, hospitality & production.';
  const prepWrapped = doc.splitTextToSize(preparedLine, pageWidth - 40);
  doc.text(prepWrapped, 20, y);
  y += prepWrapped.length * 4.8 + 5;

  // KPI Summary Card
  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);
  doc.rect(20, y, pageWidth - 40, 32, 'FD');

  const colW = (pageWidth - 40) / 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('TOTAL TENTATIVE BUDGET', 26, y + 8);
  doc.text('DESTINATION & VENUE TYPE', 26 + colW, y + 8);
  doc.text('SCALE, NIGHTS & TIER', 26 + colW * 2, y + 8);

  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(formatPdfLakhs(input.totalBudgetLakhs), 26, y + 17);

  doc.setFontSize(11);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(
    (input.destination || 'Delhi NCR').slice(0, 26),
    26 + colW,
    y + 16
  );
  doc.text(
    `${input.guestCount} Guests · ${input.nights ?? 2} Nights`,
    26 + colW * 2,
    y + 16
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('Includes 10% contingency buffer', 26, y + 25);
  doc.text(input.venueType || input.theme, 26 + colW, y + 25);
  doc.text(
    `Decor: ${input.decorTier || input.theme}`,
    26 + colW * 2,
    y + 25
  );

  y += 40;

  // Functions Included
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('INCLUDED CELEBRATIONS & CEREMONIES', 20, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const fnLines = doc.splitTextToSize(
    input.selectedFunctions.join('   ·   '),
    pageWidth - 40
  );
  doc.text(fnLines, 20, y);
  y += fnLines.length * 5 + 5;

  if (input.vendorsNeeded && input.vendorsNeeded.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('SPECIALIST VENDORS SELECTED', 20, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.espresso[0],
      PALETTE.espresso[1],
      PALETTE.espresso[2]
    );
    const vLines = doc.splitTextToSize(
      input.vendorsNeeded.join('   ·   '),
      pageWidth - 40
    );
    doc.text(vLines, 20, y);
    y += vLines.length * 5 + 6;
  }

  // Category Breakdown Table Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('CATEGORY-WISE FINANCIAL ALLOCATION', 20, y);
  y += 4;

  doc.setFillColor(
    PALETTE.champagne[0],
    PALETTE.champagne[1],
    PALETTE.champagne[2]
  );
  doc.rect(20, y, pageWidth - 40, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text('Wedding Production Category', 24, y + 6);
  doc.text('Share (%)', 132, y + 6, { align: 'right' });
  doc.text('Estimated Allocation', pageWidth - 24, y + 6, { align: 'right' });
  y += 11;

  // Breakdown Rows
  input.breakdown.forEach((row, idx) => {
    y = ensureSpace(doc, y, 14, input.brand, 'Wedding Budget Proposal');
    if (idx % 2 === 0) {
      doc.setFillColor(
        PALETTE.whiteCard[0],
        PALETTE.whiteCard[1],
        PALETTE.whiteCard[2]
      );
      doc.rect(20, y - 2, pageWidth - 40, 11, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.espresso[0],
      PALETTE.espresso[1],
      PALETTE.espresso[2]
    );
    doc.text(row.label, 24, y + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
    doc.text(`${row.sharePercent}%`, 132, y + 3.5, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text(formatPdfLakhs(row.amountLakhs), pageWidth - 24, y + 3.5, {
      align: 'right',
    });

    // Subtle allocation bar
    doc.setFillColor(235, 226, 212);
    doc.rect(24, y + 5.8, 115, 1.8, 'F');
    const barColor = idx % 2 === 0 ? PALETTE.crimson : PALETTE.gold;
    doc.setFillColor(barColor[0], barColor[1], barColor[2]);
    doc.rect(
      24,
      y + 5.8,
      Math.max(4, Math.min(115, (row.sharePercent / 45) * 115)),
      1.8,
      'F'
    );

    y += 12;
  });

  y += 6;
  y = ensureSpace(doc, y, 22, input.brand, 'Wedding Budget Proposal');
  doc.setFillColor(
    PALETTE.champagne[0],
    PALETTE.champagne[1],
    PALETTE.champagne[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.rect(20, y, pageWidth - 40, 18, 'FD');
  doc.setFont('times', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(
    'Note: Allocations are indicative studio benchmarks and are refined after venue recce & guest hospitality scoping.',
    25,
    y + 7.5,
    { maxWidth: pageWidth - 50 }
  );

  applyRoyalPageFooter(doc, input.brand);
  doc.save(
    `the-wedding-dreams-budget-proposal-${Math.round(input.totalBudgetLakhs)}L.pdf`
  );
}

export interface QuizBlueprintPDFInput {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  personaTitle: string;
  personaSummary: string;
  vibe: string;
  guestRange: string;
  eventsDays: string;
  topPriority: string;
  budgetBand: string;
  matchedVenues: { name: string; location: string; startingPrice: number }[];
  matchedVendors: { name: string; category: string; location: string }[];
  checklist: string[];
  brand: BrandSettings;
}

export async function exportQuizBlueprintPDF(
  input: QuizBlueprintPDFInput
): Promise<void> {
  if (typeof window === 'undefined') return;

  const [{ jsPDF }, logoDataUrl] = await Promise.all([
    import('jspdf'),
    loadBrandLogoDataUrl(input.brand),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = applyRoyalPageChrome(
    doc,
    input.brand,
    'Personalized Wedding Blueprint',
    logoDataUrl
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(input.personaTitle, 20, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `Prepared for ${input.clientName} (${input.clientPhone} · ${input.clientEmail})`,
    20,
    y
  );
  y += 7;

  const summaryLines = doc.splitTextToSize(
    input.personaSummary,
    pageWidth - 40
  );
  doc.setFontSize(10);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(summaryLines, 20, y);
  y += summaryLines.length * 5 + 6;

  // Discovery Summary Box
  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);
  doc.rect(20, y, pageWidth - 40, 26, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('YOUR 5-STEP CELEBRATION PROFILE', 25, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(
    `Vibe: ${input.vibe}   ·   Scale: ${input.guestRange}   ·   Duration: ${input.eventsDays}`,
    25,
    y + 14
  );
  doc.text(
    `Top Priority: ${input.topPriority}   ·   Estimated Budget Band: ${input.budgetBand}`,
    25,
    y + 20.5
  );
  y += 34;

  // Matched Venues
  if (input.matchedVenues.length > 0) {
    y = ensureSpace(doc, y, 28, input.brand, 'Personalized Wedding Blueprint');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('MATCHED HERITAGE VENUES', 20, y);
    y += 6;

    input.matchedVenues.forEach((v) => {
      y = ensureSpace(doc, y, 10, input.brand, 'Personalized Wedding Blueprint');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      doc.text(`• ${v.name}`, 23, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
      doc.text(
        `${v.location} · Starting Rs. ${v.startingPrice}L`,
        pageWidth - 23,
        y,
        { align: 'right' }
      );
      y += 6.5;
    });
    y += 4;
  }

  // Matched Vendors
  if (input.matchedVendors.length > 0) {
    y = ensureSpace(doc, y, 28, input.brand, 'Personalized Wedding Blueprint');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('MATCHED PRIORITY SPECIALISTS', 20, y);
    y += 6;

    input.matchedVendors.forEach((vnd) => {
      y = ensureSpace(doc, y, 10, input.brand, 'Personalized Wedding Blueprint');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      doc.text(`• ${vnd.name}`, 23, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
      doc.text(`${vnd.category} · ${vnd.location}`, pageWidth - 23, y, {
        align: 'right',
      });
      y += 6.5;
    });
    y += 4;
  }

  // Planning Checklist
  if (input.checklist.length > 0) {
    y = ensureSpace(doc, y, 30, input.brand, 'Personalized Wedding Blueprint');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('RECOMMENDED TIMELINE & PLANNING CHECKLIST', 20, y);
    y += 6;

    input.checklist.forEach((step) => {
      const lines = doc.splitTextToSize(`[ ] ${step}`, pageWidth - 46);
      y = ensureSpace(
        doc,
        y,
        lines.length * 5 + 3,
        input.brand,
        'Personalized Wedding Blueprint'
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      doc.text(lines, 23, y);
      y += lines.length * 4.8 + 2.5;
    });
  }

  applyRoyalPageFooter(doc, input.brand);
  doc.save(
    `the-wedding-dreams-blueprint-${sanitizePdfFilename(input.personaTitle)}.pdf`
  );
}

export async function exportVenueProposalPDF(
  venue: Venue,
  brand: BrandSettings
): Promise<void> {
  if (typeof window === 'undefined') return;

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = applyRoyalPageChrome(doc, brand, 'Venue Curated Dossier');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(
    `${venue.category.toUpperCase()}  ·  ${venue.location.toUpperCase()}`,
    20,
    y
  );
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const titleLines = doc.splitTextToSize(venue.name, pageWidth - 40);
  doc.text(titleLines, 20, y);
  y += titleLines.length * 8 + 4;

  // Metrics Box
  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);
  doc.rect(20, y, pageWidth - 40, 22, 'FD');
  const colW = (pageWidth - 40) / 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('STARTING INVESTMENT', 25, y + 7.5);
  doc.text('GUEST CAPACITY', 25 + colW, y + 7.5);
  doc.text('CURATION RATING', 25 + colW * 2, y + 7.5);

  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(`Rs. ${venue.startingPrice} Lakhs onwards`, 25, y + 15.5);

  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(venue.guestCapacity, 25 + colW, y + 15.5);
  doc.text(`${venue.rating.toFixed(1)} / 5.0 Verified`, 25 + colW * 2, y + 15.5);

  y += 32;

  // Description
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('ARCHITECTURAL OVERVIEW', 20, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const descLines = doc.splitTextToSize(venue.description, pageWidth - 40);
  doc.text(descLines, 20, y);
  y += descLines.length * 5.2 + 8;

  // Themes
  y = ensureSpace(doc, y, 22, brand, 'Venue Curated Dossier');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('RECOMMENDED CELEBRATION AESTHETICS', 20, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(venue.themes.join('   ·   '), 20, y);
  y += 10;

  // Amenities
  if (venue.amenities && venue.amenities.length > 0) {
    y = ensureSpace(doc, y, 30, brand, 'Venue Curated Dossier');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('VENUE AMENITIES & HOSPITALITY HIGHLIGHTS', 20, y);
    y += 6;

    venue.amenities.forEach((amenity) => {
      y = ensureSpace(doc, y, 8, brand, 'Venue Curated Dossier');
      doc.setFillColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
      doc.circle(22.5, y - 1.2, 0.9, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      doc.text(amenity, 26, y);
      y += 6.2;
    });
  }

  y += 6;
  y = ensureSpace(doc, y, 24, brand, 'Venue Curated Dossier');
  doc.setFillColor(
    PALETTE.champagne[0],
    PALETTE.champagne[1],
    PALETTE.champagne[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.rect(20, y, pageWidth - 40, 20, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text('Private Site Visits & Buyout Availability', 25, y + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `Contact our Venue Concierge at ${formatBrandContactPhone(brand)} or theweddingdreams2004@gmail.com for date holds and floor plans.`,
    25,
    y + 13.5,
    { maxWidth: pageWidth - 50 }
  );

  applyRoyalPageFooter(doc, brand);
  doc.save(`${sanitizePdfFilename(venue.name)}-venue-proposal.pdf`);
}

export async function exportVendorProposalPDF(
  vendor: Vendor,
  brand: BrandSettings
): Promise<void> {
  if (typeof window === 'undefined') return;

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = applyRoyalPageChrome(doc, brand, 'Artisan & Vendor Dossier');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(
    `${vendor.category.toUpperCase()}  ·  ${vendor.location.toUpperCase()}`,
    20,
    y
  );
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const titleLines = doc.splitTextToSize(vendor.name, pageWidth - 40);
  doc.text(titleLines, 20, y);
  y += titleLines.length * 8 + 4;

  // Metrics Box
  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);
  doc.rect(20, y, pageWidth - 40, 22, 'FD');
  const colW = (pageWidth - 40) / 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('STARTING FEE', 25, y + 7.5);
  doc.text('EXPERIENCE', 25 + colW, y + 7.5);
  doc.text('CLIENT RATING', 25 + colW * 2, y + 7.5);

  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(
    `${formatPdfINR(vendor.startingPrice)} ${vendor.priceUnit}`,
    25,
    y + 15.5,
    { maxWidth: colW - 6 }
  );

  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(`${vendor.experienceYears} Years`, 25 + colW, y + 15.5);
  doc.text(
    `${vendor.rating.toFixed(1)} / 5.0 Verified`,
    25 + colW * 2,
    y + 15.5
  );

  y += 32;

  // Description
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('STUDIO PROFILE & CRAFT', 20, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const descLines = doc.splitTextToSize(vendor.description, pageWidth - 40);
  doc.text(descLines, 20, y);
  y += descLines.length * 5.2 + 8;

  // Sub-categories
  if (vendor.subCategories && vendor.subCategories.length > 0) {
    y = ensureSpace(doc, y, 22, brand, 'Artisan & Vendor Dossier');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('EMPANELED SPECIALTIES', 20, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(
      PALETTE.espresso[0],
      PALETTE.espresso[1],
      PALETTE.espresso[2]
    );
    const subLines = doc.splitTextToSize(
      vendor.subCategories.join('   ·   '),
      pageWidth - 40
    );
    doc.text(subLines, 20, y);
    y += subLines.length * 5 + 7;
  }

  // Portfolio Highlights
  const highlights =
    vendor.portfolioHighlights && vendor.portfolioHighlights.length > 0
      ? vendor.portfolioHighlights
      : vendor.specialties;

  if (highlights && highlights.length > 0) {
    y = ensureSpace(doc, y, 28, brand, 'Artisan & Vendor Dossier');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('PORTFOLIO CREDENTIALS & HIGHLIGHTS', 20, y);
    y += 6;

    highlights.forEach((item) => {
      y = ensureSpace(doc, y, 8, brand, 'Artisan & Vendor Dossier');
      doc.setFillColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
      doc.circle(22.5, y - 1.2, 0.9, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      doc.text(item, 26, y);
      y += 6.2;
    });
  }

  y += 6;
  y = ensureSpace(doc, y, 24, brand, 'Artisan & Vendor Dossier');
  doc.setFillColor(
    PALETTE.champagne[0],
    PALETTE.champagne[1],
    PALETTE.champagne[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.rect(20, y, pageWidth - 40, 20, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text('Custom Package & Date Availability', 25, y + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `Contact The Wedding Dreams Artisan Concierge at ${formatBrandContactPhone(brand)} or theweddingdreams2004@gmail.com for custom quotes.`,
    25,
    y + 13.5,
    { maxWidth: pageWidth - 50 }
  );

  applyRoyalPageFooter(doc, brand);
  doc.save(`${sanitizePdfFilename(vendor.name)}-vendor-proposal.pdf`);
}
