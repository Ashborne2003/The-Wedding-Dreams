import {
  ACCENT_COLOR_SWATCHES,
  DecorStudioState,
  DRAPE_COLOR_SWATCHES,
  FLOWER_THEME_SWATCHES,
  getPresetMetaById,
} from './decorStudioTypes';

export interface PresentationCardOutput {
  dataUrl: string;
  blob: Blob;
  filename: string;
  specsSummary: string;
}

export function getDecorStateSpecsSummary(state: DecorStudioState): string {
  const presetMeta = getPresetMetaById(state.preset);
  const drapeName =
    DRAPE_COLOR_SWATCHES.find((d) => d.hex === state.drapeColor)?.name ??
    'Custom Drapes';
  const flowerName =
    FLOWER_THEME_SWATCHES.find((f) => f.id === state.flowerTheme)?.name ??
    'Signature Florals';
  const accentName =
    ACCENT_COLOR_SWATCHES.find((a) => a.id === state.accentColor)?.name ??
    'Velvet Accent';
  const lightingLabel =
    state.lightingMode === 'day'
      ? 'Daylight Lawn'
      : state.lightingMode === 'sunset'
        ? 'Golden Sunset'
        : 'Starry Night Gala';

  return `${presetMeta.name} · Drapes: ${drapeName} · Florals: ${flowerName} · Carpet & Sofa: ${accentName} · Ambiance: ${lightingLabel}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load 3D snapshot image.'));
    img.src = src;
  });
}

/**
 * Composites the captured 3D WebGL PNG onto an offscreen canvas with a royal
 * Maroon & Antique Gold footer strip for WhatsApp sharing and Client Portal publishing.
 */
export async function buildBrandedPresentationCard(
  snapshotDataUrl: string,
  state: DecorStudioState
): Promise<PresentationCardOutput> {
  const img = await loadImage(snapshotDataUrl);
  const width = Math.max(img.naturalWidth || 1280, 960);
  const imageHeight = Math.round(
    (img.naturalHeight || 720) * (width / (img.naturalWidth || 1280))
  );
  const footerHeight = Math.max(148, Math.round(width * 0.12));
  const totalHeight = imageHeight + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not initialize offscreen presentation canvas.');
  }

  // Draw 3D render
  ctx.drawImage(img, 0, 0, width, imageHeight);

  // Subtle top vignette watermark badge
  ctx.save();
  ctx.fillStyle = 'rgba(30, 22, 20, 0.56)';
  ctx.fillRect(24, 24, 240, 34);
  ctx.strokeStyle = 'rgba(197, 155, 39, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 240, 34);
  ctx.fillStyle = '#FBF7F0';
  ctx.font = '600 13px "Georgia", serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('3D ATELIER CONCEPT', 40, 41);
  ctx.restore();

  // Royal Deep Maroon footer background
  const footerY = imageHeight;
  const grad = ctx.createLinearGradient(0, footerY, width, totalHeight);
  grad.addColorStop(0, '#5E1017');
  grad.addColorStop(0.5, '#7A1620');
  grad.addColorStop(1, '#580E15');
  ctx.fillStyle = grad;
  ctx.fillRect(0, footerY, width, footerHeight);

  // Antique Gold divider border
  ctx.fillStyle = '#C59B27';
  ctx.fillRect(0, footerY, width, 4);
  ctx.fillStyle = 'rgba(197, 155, 39, 0.35)';
  ctx.fillRect(0, footerY + 8, width, 1);

  const presetMeta = getPresetMetaById(state.preset);
  const drapeSwatch = DRAPE_COLOR_SWATCHES.find(
    (d) => d.hex === state.drapeColor
  );
  const flowerSwatch = FLOWER_THEME_SWATCHES.find(
    (f) => f.id === state.flowerTheme
  );
  const accentSwatch = ACCENT_COLOR_SWATCHES.find(
    (a) => a.id === state.accentColor
  );
  const lightingLabel =
    state.lightingMode === 'day'
      ? 'Daylight Lawn'
      : state.lightingMode === 'sunset'
        ? 'Golden Sunset'
        : 'Starry Night';

  const padX = Math.round(width * 0.035);

  // Brand signature (left)
  ctx.fillStyle = '#E8C96D';
  ctx.font = `600 ${Math.round(footerHeight * 0.14)}px "Georgia", serif`;
  ctx.textBaseline = 'top';
  ctx.fillText('BESPOKE SCENOGRAPHY CONCEPT', padX, footerY + Math.round(footerHeight * 0.18));

  ctx.fillStyle = '#FBF7F0';
  ctx.font = `700 ${Math.round(footerHeight * 0.25)}px "Georgia", serif`;
  ctx.fillText('The Wedding Dreams®', padX, footerY + Math.round(footerHeight * 0.39));

  ctx.fillStyle = 'rgba(251, 247, 240, 0.78)';
  ctx.font = `500 ${Math.round(footerHeight * 0.125)}px sans-serif`;
  ctx.fillText(
    `${presetMeta.name}  ·  ${presetMeta.tag}`,
    padX,
    footerY + Math.round(footerHeight * 0.72)
  );

  // Right-aligned Theme Specs + Color Swatch dots
  const rightX = width - padX;
  ctx.textAlign = 'right';

  ctx.fillStyle = '#E8C96D';
  ctx.font = `600 ${Math.round(footerHeight * 0.13)}px sans-serif`;
  ctx.fillText(
    `AMBIANCE: ${lightingLabel.toUpperCase()}`,
    rightX,
    footerY + Math.round(footerHeight * 0.2)
  );

  ctx.fillStyle = '#FBF7F0';
  ctx.font = `500 ${Math.round(footerHeight * 0.14)}px sans-serif`;
  ctx.fillText(
    `Drapes: ${drapeSwatch?.name ?? 'Custom'}   |   Florals: ${flowerSwatch?.name ?? 'Custom'}`,
    rightX,
    footerY + Math.round(footerHeight * 0.44)
  );

  ctx.fillStyle = 'rgba(251, 247, 240, 0.85)';
  ctx.font = `500 ${Math.round(footerHeight * 0.125)}px sans-serif`;
  ctx.fillText(
    `Carpet & Velvet: ${accentSwatch?.name ?? 'Custom'}`,
    rightX,
    footerY + Math.round(footerHeight * 0.68)
  );

  // Swatch indicator dots on bottom right
  const dotR = Math.max(7, Math.round(footerHeight * 0.06));
  const dotY = footerY + Math.round(footerHeight * 0.74);
  const dotColors = [
    state.drapeColor,
    flowerSwatch?.primaryHex ?? '#F59E0B',
    accentSwatch?.hex ?? '#7A1620',
  ];
  const textWidth = ctx.measureText(
    `Carpet & Velvet: ${accentSwatch?.name ?? 'Custom'}`
  ).width;
  dotColors.forEach((hex, idx) => {
    const cx = rightX - textWidth - 24 - (2 - idx) * (dotR * 2.5);
    ctx.beginPath();
    ctx.arc(cx, dotY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = hex;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E8C96D';
    ctx.stroke();
  });

  ctx.textAlign = 'left';

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to export PNG blob.'))),
      'image/png'
    );
  });

  const slug = `${state.preset}-${state.lightingMode}`;
  return {
    dataUrl,
    blob,
    filename: `The-Wedding-Dreams-${slug}.png`,
    specsSummary: getDecorStateSpecsSummary(state),
  };
}
