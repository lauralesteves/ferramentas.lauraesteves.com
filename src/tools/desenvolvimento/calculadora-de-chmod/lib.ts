/** Permissões Unix: octal ↔ simbólico ↔ comando chmod. */

export type Who = 'owner' | 'group' | 'others';
export type Bit = 'r' | 'w' | 'x';

export interface Perms {
  owner: Record<Bit, boolean>;
  group: Record<Bit, boolean>;
  others: Record<Bit, boolean>;
  setuid: boolean;
  setgid: boolean;
  sticky: boolean;
}

export const WHO: { key: Who; label: string; letter: 'u' | 'g' | 'o' }[] = [
  { key: 'owner', label: 'Dono', letter: 'u' },
  { key: 'group', label: 'Grupo', letter: 'g' },
  { key: 'others', label: 'Outros', letter: 'o' },
];

export const BITS: { key: Bit; label: string; value: number }[] = [
  { key: 'r', label: 'Leitura', value: 4 },
  { key: 'w', label: 'Gravação', value: 2 },
  { key: 'x', label: 'Execução', value: 1 },
];

const digit = (d: number): Record<Bit, boolean> => ({
  r: (d & 4) !== 0,
  w: (d & 2) !== 0,
  x: (d & 1) !== 0,
});

const digitOf = (p: Record<Bit, boolean>) =>
  (p.r ? 4 : 0) + (p.w ? 2 : 0) + (p.x ? 1 : 0);

export function fromOctal(input: string): Perms | null {
  const text = input.trim().replace(/^0o/i, '');
  if (!/^[0-7]{3,4}$/.test(text)) return null;
  const digits = text.padStart(4, '0').split('').map(Number);
  return {
    setuid: (digits[0] & 4) !== 0,
    setgid: (digits[0] & 2) !== 0,
    sticky: (digits[0] & 1) !== 0,
    owner: digit(digits[1]),
    group: digit(digits[2]),
    others: digit(digits[3]),
  };
}

export function specialDigit(p: Perms): number {
  return (p.setuid ? 4 : 0) + (p.setgid ? 2 : 0) + (p.sticky ? 1 : 0);
}

/** "755", ou "4755" quando há bits especiais. */
export function toOctal(p: Perms, forceFour = false): string {
  const special = specialDigit(p);
  const base = `${digitOf(p.owner)}${digitOf(p.group)}${digitOf(p.others)}`;
  return special || forceFour ? `${special}${base}` : base;
}

/** "rwxr-xr-x" (com s/S/t/T para os bits especiais). */
export function toSymbolic(p: Perms): string {
  const part = (bits: Record<Bit, boolean>, special: boolean, ch: 's' | 't') =>
    `${bits.r ? 'r' : '-'}${bits.w ? 'w' : '-'}${
      special ? (bits.x ? ch : ch.toUpperCase()) : bits.x ? 'x' : '-'
    }`;
  return (
    part(p.owner, p.setuid, 's') +
    part(p.group, p.setgid, 's') +
    part(p.others, p.sticky, 't')
  );
}

/** Lê "rwxr-xr-x" ou "-rwxr-xr-x" / "drwxr-xr-x" (como no ls -l). */
export function fromSymbolic(input: string): Perms | null {
  let text = input.trim();
  if (text.length === 10) text = text.slice(1);
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(text)) return null;
  const read = (s: string): Record<Bit, boolean> => ({
    r: s[0] === 'r',
    w: s[1] === 'w',
    x: s[2] === 'x' || s[2] === 's' || s[2] === 't',
  });
  return {
    owner: read(text.slice(0, 3)),
    group: read(text.slice(3, 6)),
    others: read(text.slice(6, 9)),
    setuid: /[sS]/.test(text[2]),
    setgid: /[sS]/.test(text[5]),
    sticky: /[tT]/.test(text[8]),
  };
}

/** Forma do chmod simbólico: u=rwx,g=rx,o=rx (com s e t quando houver). */
export function toChmodSymbolic(p: Perms): string {
  return WHO.map(({ key, letter }) => {
    const b = p[key];
    let s = `${b.r ? 'r' : ''}${b.w ? 'w' : ''}${b.x ? 'x' : ''}`;
    if ((key === 'owner' && p.setuid) || (key === 'group' && p.setgid))
      s += 's';
    if (key === 'others' && p.sticky) s += 't';
    return `${letter}=${s}`;
  }).join(',');
}

/** Coloca aspas simples no nome do arquivo quando necessário. */
export function shellQuote(name: string): string {
  if (/^[\w./@%+=:,-]+$/.test(name)) return name;
  return `'${name.replace(/'/g, `'\\''`)}'`;
}

export function chmodCommand(
  p: Perms,
  file: string,
  options: { recursive?: boolean; symbolic?: boolean } = {},
): string {
  const mode = options.symbolic ? toChmodSymbolic(p) : toOctal(p);
  const target = shellQuote(file.trim() || 'arquivo');
  return `chmod ${options.recursive ? '-R ' : ''}${mode} ${target}`;
}

const verbs = (b: Record<Bit, boolean>): string => {
  const list = [b.r && 'ler', b.w && 'gravar', b.x && 'executar'].filter(
    Boolean,
  ) as string[];
  if (!list.length) return 'não tem nenhuma permissão';
  if (list.length === 1) return `pode ${list[0]}`;
  return `pode ${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
};

/** Explicação em português, uma frase por grupo. */
export function describe(p: Perms): string[] {
  const lines = [
    `O dono ${verbs(p.owner)}.`,
    `O grupo ${verbs(p.group)}.`,
    `Os outros usuários ${verbs(p.others).replace('pode', 'podem').replace('não tem', 'não têm')}.`,
  ];
  if (p.setuid)
    lines.push('Setuid: o programa roda com as permissões do dono.');
  if (p.setgid) {
    lines.push(
      'Setgid: roda com o grupo do arquivo; em pastas, arquivos novos herdam o grupo.',
    );
  }
  if (p.sticky) {
    lines.push(
      'Sticky: em pastas, só o dono de cada arquivo pode apagá-lo ou renomeá-lo.',
    );
  }
  return lines;
}

export function warnings(p: Perms): string[] {
  const list: string[] = [];
  if (p.others.w) {
    list.push(
      'Qualquer usuário pode alterar este arquivo. Evite gravação para "outros".',
    );
  }
  if (p.setuid && p.owner.x) {
    list.push(
      'Setuid em executáveis é sensível: um bug no programa pode dar acesso indevido.',
    );
  }
  if ((p.setuid && !p.owner.x) || (p.setgid && !p.group.x)) {
    list.push(
      'Setuid/setgid sem execução aparece como S maiúsculo e normalmente não tem efeito.',
    );
  }
  if (!p.owner.r && !p.owner.w && !p.owner.x) {
    list.push('Nem o dono tem permissão. Só o root vai conseguir acessar.');
  }
  return list;
}

export const PRESETS: { octal: string; label: string }[] = [
  { octal: '644', label: 'Arquivo comum' },
  { octal: '755', label: 'Script ou pasta' },
  { octal: '600', label: 'Arquivo privado (ex.: chave SSH)' },
  { octal: '700', label: 'Pasta privada' },
  { octal: '664', label: 'Arquivo do grupo' },
  { octal: '775', label: 'Pasta do grupo' },
  { octal: '400', label: 'Somente leitura do dono' },
  { octal: '1777', label: 'Pasta compartilhada (/tmp)' },
  { octal: '2775', label: 'Pasta de equipe (herda o grupo)' },
];
