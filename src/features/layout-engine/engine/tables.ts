import { TableConfig } from './types';

/**
 * Rules for a single table's booking settings. Pure functions; the document
 * operations in tableOps.ts apply them.
 */

/** Default smallest party: half the seats, rounded up, so a 4-top is not sold to one guest. */
export const defaultMinParty = (chairCount: number) => Math.max(1, Math.ceil(chairCount / 2));

export const newTableConfig = (number: number, chairCount: number): TableConfig => ({
  number,
  chairCount,
  minParty: defaultMinParty(chairCount),
  maxParty: chairCount,
  reservable: true,
  category: 'standard',
  vip: false,
  accessible: false,
  availability: 'available',
});

export const TABLE_CATEGORIES: { id: TableConfig['category']; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'booth', label: 'Booth' },
  { id: 'bar', label: 'Bar' },
  { id: 'highTop', label: 'High-top' },
  { id: 'lounge', label: 'Lounge' },
];

/** Plain-language problems with a table's party settings; empty when valid. */
export const validateTableConfig = (t: TableConfig): string[] => {
  const errors: string[] = [];
  if (!Number.isInteger(t.number) || t.number < 1 || t.number > 999) {
    errors.push('Table number must be between 1 and 999');
  }
  if (!Number.isInteger(t.minParty) || t.minParty < 1) {
    errors.push('Minimum party is at least 1');
  }
  if (t.maxParty > t.chairCount) {
    errors.push(`At most ${t.chairCount} guests fit at ${t.chairCount} chairs`);
  }
  if (t.minParty > t.maxParty) {
    errors.push('Minimum party cannot be larger than the maximum');
  }
  if (t.name !== undefined && t.name.trim().length > 40) {
    errors.push('Name is at most 40 characters');
  }
  return errors;
};

/** Whether online booking may offer this table at all (ignoring time). */
export const isBookable = (t: TableConfig) => t.reservable && t.availability === 'available';

export const tableLabel = (t: Pick<TableConfig, 'number' | 'name'>) =>
  t.name?.trim() ? `${t.name.trim()} (T${t.number})` : `Table ${t.number}`;
