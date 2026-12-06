/** Validação de CPF e CNPJ pelos dígitos verificadores. */

const digits = (s: string) => s.replace(/\D/g, '');

export function isValidCpf(input: string): boolean {
  const d = digits(input);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export function isValidCnpj(input: string): boolean {
  const d = digits(input);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (len: number) => {
    const weights =
      len === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((s, w, i) => s + w * Number(d[i]), 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

export type DocKind = 'cpf' | 'cnpj' | 'vazio' | 'invalido';

export function checkDocument(input: string): DocKind {
  const d = digits(input);
  if (!d) return 'vazio';
  if (d.length === 11) return isValidCpf(d) ? 'cpf' : 'invalido';
  if (d.length === 14) return isValidCnpj(d) ? 'cnpj' : 'invalido';
  return 'invalido';
}

export function formatDocument(input: string): string {
  const d = digits(input);
  if (d.length === 11)
    return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (d.length === 14)
    return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return input.trim();
}
