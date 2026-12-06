import { describe, expect, it } from 'vitest';
import {
  buildRows,
  cleanText,
  exportCsv,
  parsePages,
  statusFor,
  truncate,
} from './lib';

const LONG =
  'Aprenda a fazer pão de queijo mineiro em casa com polvilho azedo, queijo canastra e leite. Receita testada, rende 30 unidades e fica pronta em 40 minutos. Dicas de congelamento e de forno elétrico incluídas no final do texto para você.';

describe('parsePages', () => {
  it('lê linhas com barra vertical', () => {
    expect(
      parsePages('Título A | Texto A\nSó texto\n/a | T | X | Y', 'linhas'),
    ).toEqual([
      { url: '', title: 'Título A', text: 'Texto A' },
      { url: '', title: '', text: 'Só texto' },
      { url: '/a', title: 'T', text: 'X Y' },
    ]);
  });

  it('lê CSV com cabeçalho em qualquer ordem', () => {
    expect(
      parsePages('Descrição,URL,Título\n"Olá, mundo",/x,Oi', 'csv'),
    ).toEqual([{ url: '/x', title: 'Oi', text: 'Olá, mundo' }]);
  });

  it('lê CSV sem cabeçalho por posição', () => {
    expect(parsePages('Bolo;Receita simples', 'csv')).toEqual([
      { url: '', title: 'Bolo', text: 'Receita simples' },
    ]);
  });
});

describe('truncate', () => {
  it('não mexe no que já cabe', () => {
    expect(truncate('  Curto   e <b>bom</b>  ', { maxChars: 155 })).toBe(
      'Curto e bom',
    );
  });

  it('corta em palavra inteira com reticências', () => {
    const out = truncate(LONG, { maxChars: 155, ellipsis: true });
    expect([...out].length).toBeLessThanOrEqual(155);
    expect(LONG.startsWith(out.replace(/…$/, '')) || out.endsWith('.')).toBe(
      true,
    );
  });

  it('prefere terminar em fim de frase', () => {
    const out = truncate(LONG, { maxChars: 160 });
    expect(out).toBe(
      'Aprenda a fazer pão de queijo mineiro em casa com polvilho azedo, queijo canastra e leite. Receita testada, rende 30 unidades e fica pronta em 40 minutos.',
    );
  });

  it('não termina em preposição', () => {
    const out = truncate(
      'Um texto qualquer sobre a vida de um gato muito curioso',
      { maxChars: 30 },
    );
    expect(out).toBe('Um texto qualquer…');
  });

  it('respeita limite de palavras', () => {
    expect(
      truncate('um dois três quatro cinco', {
        maxChars: 155,
        maxWords: 3,
        ellipsis: false,
      }),
    ).toBe('um dois três');
  });

  it('limpa markdown e links', () => {
    expect(cleanText('**Oi** [site](https://x.com) # título')).toBe(
      'Oi site título',
    );
  });
});

describe('linhas e exportação', () => {
  it('classifica e exporta', () => {
    expect(statusFor(0, 155)).toBe('vazia');
    expect(statusFor(50, 155)).toBe('curta');
    expect(statusFor(120, 155)).toBe('boa');
    const rows = buildRows([{ url: '/p', title: 'x'.repeat(61), text: LONG }], {
      maxChars: 155,
    });
    expect(rows[0].titleTooLong).toBe(true);
    expect(rows[0].truncated).toBe(true);
    expect(rows[0].status).toBe('boa');
    const csv = exportCsv(rows, ';');
    expect(csv.startsWith('﻿url;titulo')).toBe(true);
    expect(csv.split('\r\n')).toHaveLength(2);
  });
});
