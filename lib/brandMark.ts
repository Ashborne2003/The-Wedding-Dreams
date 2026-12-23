/**
 * Safely strips any trailing ® characters so brand formatting never produces duplicates (®®).
 */
export function stripTrailingReg(name?: string | null): string {
  return (name || 'The Wedding Dreams').trim().replace(/®+$/g, '').trim();
}

/**
 * Formats a brand name with a single trailing registered trademark mark (®).
 */
export function formatBrandWithReg(name?: string | null): string {
  return `${stripTrailingReg(name)}®`;
}
