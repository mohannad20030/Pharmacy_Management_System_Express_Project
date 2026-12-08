import { pluralize } from '../../utils/format';
import type { InventorySummary } from '../../utils/inventory';

/** One sentence on the state of the shelves, from real counts only. */
export function contextLine(summary: InventorySummary | null): { text: string; tone: string } {
  if (!summary) return { text: 'Checking today’s inventory…', tone: 'var(--stone-300)' };
  if (summary.total === 0) return { text: 'No medicines in inventory yet.', tone: 'var(--stone-300)' };
  const problems: string[] = [];
  if (summary.expired.length) problems.push(`${summary.expired.length} expired`);
  if (summary.outOfStock.length) problems.push(`${summary.outOfStock.length} out of stock`);
  if (summary.expiringSoon.length) problems.push(`${summary.expiringSoon.length} expiring soon`);
  if (summary.lowStock.length) problems.push(`${summary.lowStock.length} running low`);
  if (problems.length === 0) {
    return { text: `All ${pluralize(summary.total, 'medicine')} are stocked and in date.`, tone: 'var(--color-success-mark)' };
  }
  const severe = summary.expired.length > 0 || summary.outOfStock.length > 0;
  return {
    text: `${pluralize(summary.attention.length, 'medicine needs', 'medicines need')} attention: ${problems.join(', ')}.`,
    tone: severe ? 'var(--color-danger-mark)' : 'var(--color-warning-mark)',
  };
}
