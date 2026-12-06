/** Formatação numérica em pt-BR, compartilhada pelas ferramentas. */

export const formatNumber = (value: number, maxDecimals = 2): string =>
  Number.isFinite(value)
    ? value.toLocaleString('pt-BR', { maximumFractionDigits: maxDecimals })
    : '—';

export const formatCurrency = (value: number): string =>
  Number.isFinite(value)
    ? value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—';

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatNumber(value, unit === 0 ? 0 : 1)} ${units[unit]}`;
};

/** Aceita vírgula ou ponto como separador decimal. Retorna NaN se vazio ou inválido. */
export const parseNumber = (input: string): number => {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (normalized === '') return Number.NaN;
  return Number(normalized);
};
