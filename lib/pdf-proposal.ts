'use client';

import type { jsPDF as JsPDFInstance } from 'jspdf';
import { BrandSettings, Vendor, Venue } from '@/lib/twd-types';
import { formatBrandWithReg } from '@/lib/brandMark';

const PALETTE = {
  ivory: [251, 247, 240] as const,
  champagne: [243, 235, 224] as const,
  whiteCard: [255, 253, 249] as const,
  espresso: [30, 22, 20] as const,
  muted: [92, 79, 71] as const,
  crimson: [158, 27, 36] as const,
  gold: [197, 155, 39] as const,
};

function sanitizePdfText(raw: string | undefined | null): string {
  return (raw ?? '')
    .replace(/₹\s*/g, 'Rs. ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim();
}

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

interface LoadedBrandLogo {
  dataUrl: string;
  aspectRatio: number;
}

async function compositeLogoOnIvoryPng(
  src: string
): Promise<LoadedBrandLogo | null> {
  if (typeof window === 'undefined') return null;
  return await new Promise<LoadedBrandLogo | null>((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 400;
        const h = img.naturalHeight || 120;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        // Explicitly fill Royal Ivory header background so transparent PNGs never turn black in jsPDF
        ctx.fillStyle = '#FBF7F0';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve({ dataUrl: pngDataUrl, aspectRatio: w / h });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadBrandLogoDataUrl(
  brand: BrandSettings
): Promise<LoadedBrandLogo | null> {
  if (typeof window === 'undefined') return null;
  if (brand.logoDataUrl && brand.logoDataUrl.startsWith('data:image/')) {
    const composited = await compositeLogoOnIvoryPng(brand.logoDataUrl);
    if (composited) return composited;
  }
  return await compositeLogoOnIvoryPng('/images/logo-full-bg-rem.png');
}

function drawVectorRegMark(
  doc: JsPDFInstance,
  x: number,
  y: number,
  radius = 1.9,
  color: readonly [number, number, number] = PALETTE.gold
) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.28);
  doc.circle(x, y, radius, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(radius * 2.15);
  doc.setTextColor(color[0], color[1], color[2]);
  doc.text('R', x, y + radius * 0.36, { align: 'center' });
}

function applyRoyalPageChrome(
  doc: JsPDFInstance,
  brand: BrandSettings,
  documentLabel: string,
  logo?: LoadedBrandLogo | null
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

  // Royal Ivory header band
  doc.setFillColor(PALETTE.ivory[0], PALETTE.ivory[1], PALETTE.ivory[2]);
  doc.rect(12.5, 12.5, pageWidth - 25, 31, 'F');

  let renderedLogo = false;
  if (logo?.dataUrl) {
    try {
      const logoH = 19;
      const logoW = Math.min(76, Math.max(24, logoH * logo.aspectRatio));
      doc.addImage(logo.dataUrl, 'PNG', 18, 17.5, logoW, logoH);
      // Crisp vector circled-R at top-right corner of the embedded brand logo
      drawVectorRegMark(doc, 18 + logoW + 2.2, 19.6, 1.85, PALETTE.gold);
      renderedLogo = true;
    } catch {
      renderedLogo = false;
    }
  }

  if (!renderedLogo) {
    const companyTitle = formatBrandWithReg(brand.companyName).toUpperCase();
    doc.setFont('times', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(
      PALETTE.espresso[0],
      PALETTE.espresso[1],
      PALETTE.espresso[2]
    );
    doc.text(companyTitle, 20, 29);
  }

  // Right-aligned Document Type label & Issue Date
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(documentLabel.toUpperCase(), pageWidth - 18, 24.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `Issued: ${new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    pageWidth - 18,
    30.5,
    { align: 'right' }
  );

  // Antique Gold header divider rule
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.6);
  doc.line(12.5, 43.5, pageWidth - 12.5, 43.5);

  return 53;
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
    `${formatBrandWithReg(brand.companyName)} · Luxury Weddings & Event Scenography`,
    20,
    pageHeight - 18.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    `${contactPhone} · Est. 1982 · theweddingdreams.co.in`,
    20,
    pageHeight - 14
  );

  doc.text(
    `Delhi Cantt, New Delhi`,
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
  documentLabel: string,
  logo?: LoadedBrandLogo | null
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + neededHeight <= pageHeight - 28) {
    return y;
  }
  applyRoyalPageFooter(doc, brand);
  doc.addPage();
  return applyRoyalPageChrome(doc, brand, documentLabel, logo);
}

function renderAtelierExperienceAndNextSteps(
  doc: JsPDFInstance,
  startY: number,
  brand: BrandSettings,
  documentLabel: string,
  logo?: LoadedBrandLogo | null
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentW = pageWidth - 40;
  let y = ensureSpace(doc, startY, 56, brand, documentLabel, logo);

  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.3);
  doc.rect(20, y, contentW, 48, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text("WHAT'S INCLUDED IN YOUR ATELIER EXPERIENCE", 25, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  const includedLines = doc.splitTextToSize(
    '• Dedicated Senior Wedding Producer & Hospitality Desk   • Bespoke 3D Scenography & Floral Direction   • Vetted Pan-India Heritage Venues & Empaneled Artisans   • Transparent Vendor Contracting & Show-Calling',
    contentW - 10
  );
  doc.text(includedLines, 25, y + 13);

  const nextY = y + 14 + includedLines.length * 4.3 + 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('RECOMMENDED NEXT STEPS', 25, nextY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  const nextStepsLines = doc.splitTextToSize(
    '1. Schedule a 20-minute discovery consultation with our Delhi Cantt studio.   2. Lock preferred celebration dates and tour 2–3 shortlisted properties.   3. Receive an itemized production & spatial design blueprint.',
    contentW - 10
  );
  doc.text(nextStepsLines, 25, nextY + 5.5);

  return y + 54;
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
  weddingSeason?: string;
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

  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    loadBrandLogoDataUrl(input.brand),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentW = pageWidth - 40;
  let y = applyRoyalPageChrome(
    doc,
    input.brand,
    'Wedding Budget Proposal',
    logo
  );

  // Proposal Headline
  doc.setFont('times', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('Bespoke Wedding Budget Blueprint', 20, y);
  y += 7;

  // Client Details & Proposal Metadata Block
  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);

  const clientLine = input.clientName
    ? `${input.clientName}${input.clientPhone ? ` · ${input.clientPhone}` : ''}${input.clientEmail ? ` · ${input.clientEmail}` : ''}`
    : 'Private Atelier Estimate';
  const clientWrapped = doc.splitTextToSize(clientLine, contentW - 12);
  const destText = input.destination || 'Delhi NCR';
  const destWrapped = doc.splitTextToSize(destText, (contentW - 16) / 3 - 4);
  const venueWrapped = doc.splitTextToSize(
    input.venueType || input.theme,
    (contentW - 16) / 3 - 4
  );
  const cardHeight = Math.max(
    36,
    14 + clientWrapped.length * 4.5 + Math.max(destWrapped.length, venueWrapped.length) * 4.5 + 10
  );

  doc.rect(20, y, contentW, cardHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('PREPARED FOR', 25, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(clientWrapped, 25, y + 11.5);

  const kpiY = y + 13 + clientWrapped.length * 4.5;
  const colW = (contentW - 10) / 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('TOTAL TENTATIVE BUDGET', 25, kpiY);
  doc.text('DESTINATION & VENUE', 25 + colW, kpiY);
  doc.text('GUESTS, NIGHTS & TIER', 25 + colW * 2, kpiY);

  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(formatPdfLakhs(input.totalBudgetLakhs), 25, kpiY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(destWrapped, 25 + colW, kpiY + 5.5);
  doc.text(
    `${input.guestCount} Guests · ${input.nights ?? 2} Night${(input.nights ?? 2) > 1 ? 's' : ''}`,
    25 + colW * 2,
    kpiY + 5.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text(
    venueWrapped,
    25 + colW,
    kpiY + 6 + destWrapped.length * 4.3
  );
  doc.text(
    input.weddingSeason
      ? `Decor: ${input.decorTier || input.theme} · ${input.weddingSeason}`
      : `Decor Tier: ${input.decorTier || input.theme}`,
    25 + colW * 2,
    kpiY + 10.5
  );

  y += cardHeight + 8;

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
    y = ensureSpace(doc, y, 14, input.brand, 'Wedding Budget Proposal', logo);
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

  y += 4;
  y = ensureSpace(doc, y, 52, input.brand, 'Wedding Blueprint', logo);

  // Recommended Planning Timeline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('RECOMMENDED PLANNING TIMELINE', 20, y);
  y += 6;

  const timelineSteps = [
    {
      phase: '6+ Months Out',
      detail: `Lock ${input.destination || 'destination'} ${input.venueType || 'venue'} dates, room blocks & core hospitality.`,
    },
    {
      phase: '3 Months Out',
      detail: `Finalize ${input.decorTier || input.theme} scenography, cinema/photography & culinary menus.`,
    },
    {
      phase: '1 Month Out',
      detail: 'Guest RSVPs, logistics chart, airport transfers & sound/lighting walkthrough.',
    },
    {
      phase: 'Wedding Week',
      detail: 'On-site production, welcome hampers, artist hospitality & seamless pheras.',
    },
  ];

  timelineSteps.forEach((step) => {
    doc.setFillColor(PALETTE.champagne[0], PALETTE.champagne[1], PALETTE.champagne[2]);
    doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
    doc.setLineWidth(0.25);
    doc.roundedRect(20, y, pageWidth - 40, 10, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
    doc.text(step.phase.toUpperCase(), 24, y + 6.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(PALETTE.espresso[0], PALETTE.espresso[1], PALETTE.espresso[2]);
    const stepLines = doc.splitTextToSize(step.detail, pageWidth - 82);
    doc.text(stepLines[0], 62, y + 6.4);
    y += 12;
  });

  y += 4;
  y = renderAtelierExperienceAndNextSteps(
    doc,
    y,
    input.brand,
    'Wedding Blueprint',
    logo
  );

  applyRoyalPageFooter(doc, input.brand);
  doc.save(
    `the-wedding-dreams-blueprint-${Math.round(input.totalBudgetLakhs)}L.pdf`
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

  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    loadBrandLogoDataUrl(input.brand),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentW = pageWidth - 40;
  let y = applyRoyalPageChrome(
    doc,
    input.brand,
    'Personalized Wedding Blueprint',
    logo
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(input.personaTitle),
    contentW
  );
  doc.text(titleLines, 20, y);
  y += titleLines.length * 7.5 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  const clientPrepLines = doc.splitTextToSize(
    sanitizePdfText(
      `Prepared for ${input.clientName} (${input.clientPhone} | ${input.clientEmail})`
    ),
    contentW
  );
  doc.text(clientPrepLines, 20, y);
  y += clientPrepLines.length * 4.8 + 4;

  const summaryLines = doc.splitTextToSize(
    sanitizePdfText(input.personaSummary),
    contentW
  );
  doc.setFontSize(10);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(summaryLines, 20, y);
  y += summaryLines.length * 5 + 6;

  // Discovery Summary Box (padded 2-column grid, dynamic height, zero border overflow)
  const colGap = 8;
  const colW = (contentW - 10 - colGap) / 2;
  const col1X = 25;
  const col2X = 25 + colW + colGap;

  const vibeLines = doc.splitTextToSize(
    sanitizePdfText(input.vibe),
    colW
  );
  const scaleLines = doc.splitTextToSize(
    sanitizePdfText(input.guestRange),
    colW
  );
  const durationLines = doc.splitTextToSize(
    sanitizePdfText(input.eventsDays),
    colW
  );
  const priorityLines = doc.splitTextToSize(
    sanitizePdfText(input.topPriority),
    colW
  );
  const budgetLines = doc.splitTextToSize(
    sanitizePdfText(input.budgetBand),
    contentW - 10
  );

  const row1Lines = Math.max(vibeLines.length, scaleLines.length);
  const row2Lines = Math.max(durationLines.length, priorityLines.length);
  const boxHeight =
    14 +
    (row1Lines * 4.4 + 7) +
    (row2Lines * 4.4 + 7) +
    (budgetLines.length * 4.4 + 6) +
    4;

  doc.setFillColor(
    PALETTE.whiteCard[0],
    PALETTE.whiteCard[1],
    PALETTE.whiteCard[2]
  );
  doc.setDrawColor(PALETTE.gold[0], PALETTE.gold[1], PALETTE.gold[2]);
  doc.setLineWidth(0.35);
  doc.rect(20, y, contentW, boxHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text('YOUR 5-STEP CELEBRATION PROFILE', 25, y + 7);

  let gridY = y + 14;

  // Row 1: Vibe | Guest Scale
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('WEDDING VIBE', col1X, gridY);
  doc.text('GUEST SCALE', col2X, gridY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(vibeLines, col1X, gridY + 4.5);
  doc.text(scaleLines, col2X, gridY + 4.5);

  gridY += row1Lines * 4.4 + 7;

  // Row 2: Duration | Top Priority
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('EVENTS & DURATION', col1X, gridY);
  doc.text('TOP PRIORITY', col2X, gridY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(
    PALETTE.espresso[0],
    PALETTE.espresso[1],
    PALETTE.espresso[2]
  );
  doc.text(durationLines, col1X, gridY + 4.5);
  doc.text(priorityLines, col2X, gridY + 4.5);

  gridY += row2Lines * 4.4 + 7;

  // Row 3: Estimated Budget Band (full width)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
  doc.text('ESTIMATED BUDGET BAND', col1X, gridY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(PALETTE.crimson[0], PALETTE.crimson[1], PALETTE.crimson[2]);
  doc.text(budgetLines, col1X, gridY + 4.5);

  y += boxHeight + 8;

  // Matched Venues
  if (input.matchedVenues.length > 0) {
    y = ensureSpace(doc, y, 28, input.brand, 'Personalized Wedding Blueprint', logo);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('MATCHED HERITAGE VENUES', 20, y);
    y += 6;

    input.matchedVenues.forEach((v, idx) => {
      y = ensureSpace(doc, y, 10, input.brand, 'Personalized Wedding Blueprint', logo);
      if (idx % 2 === 0) {
        doc.setFillColor(PALETTE.whiteCard[0], PALETTE.whiteCard[1], PALETTE.whiteCard[2]);
        doc.rect(20, y - 4, contentW, 7.5, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      const nameWrapped = doc.splitTextToSize(`• ${v.name}`, contentW * 0.56);
      doc.text(nameWrapped[0] || `• ${v.name}`, 23, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
      doc.text(
        `${v.location} · Starting Rs. ${v.startingPrice}L`,
        pageWidth - 23,
        y,
        { align: 'right' }
      );
      y += 7.5;
    });
    y += 4;
  }

  // Matched Vendors
  if (input.matchedVendors.length > 0) {
    y = ensureSpace(doc, y, 28, input.brand, 'Personalized Wedding Blueprint', logo);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(
      PALETTE.crimson[0],
      PALETTE.crimson[1],
      PALETTE.crimson[2]
    );
    doc.text('MATCHED PRIORITY SPECIALISTS', 20, y);
    y += 6;

    input.matchedVendors.forEach((vnd, idx) => {
      y = ensureSpace(doc, y, 10, input.brand, 'Personalized Wedding Blueprint', logo);
      if (idx % 2 === 0) {
        doc.setFillColor(PALETTE.whiteCard[0], PALETTE.whiteCard[1], PALETTE.whiteCard[2]);
        doc.rect(20, y - 4, contentW, 7.5, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(
        PALETTE.espresso[0],
        PALETTE.espresso[1],
        PALETTE.espresso[2]
      );
      const nameWrapped = doc.splitTextToSize(`• ${vnd.name}`, contentW * 0.56);
      doc.text(nameWrapped[0] || `• ${vnd.name}`, 23, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(PALETTE.muted[0], PALETTE.muted[1], PALETTE.muted[2]);
      doc.text(`${vnd.category} · ${vnd.location}`, pageWidth - 23, y, {
        align: 'right',
      });
      y += 7.5;
    });
    y += 4;
  }

  // Planning Checklist
  if (input.checklist.length > 0) {
    y = ensureSpace(doc, y, 30, input.brand, 'Personalized Wedding Blueprint', logo);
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
      const lines = doc.splitTextToSize(`[ ] ${step}`, contentW - 6);
      y = ensureSpace(
        doc,
        y,
        lines.length * 5 + 3,
        input.brand,
        'Personalized Wedding Blueprint',
        logo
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
    y += 4;
  }

  y = renderAtelierExperienceAndNextSteps(
    doc,
    y,
    input.brand,
    'Personalized Wedding Blueprint',
    logo
  );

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
    `Contact The Wedding Dreams® Artisan Concierge at ${formatBrandContactPhone(brand)} or theweddingdreams2004@gmail.com for custom quotes.`,
    25,
    y + 13.5,
    { maxWidth: pageWidth - 50 }
  );

  applyRoyalPageFooter(doc, brand);
  doc.save(`${sanitizePdfFilename(vendor.name)}-vendor-proposal.pdf`);
}
