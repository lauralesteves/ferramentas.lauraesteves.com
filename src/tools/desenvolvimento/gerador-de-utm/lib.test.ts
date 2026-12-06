import { describe, expect, it } from 'vitest';
import { buildUtmUrl, cleanValue, normalizeBase, type UtmParams } from './lib';

const params = (p: Partial<UtmParams> = {}): UtmParams => ({
  source: 'instagram',
  medium: 'social',
  campaign: 'black-friday',
  term: '',
  content: '',
  id: '',
  ...p,
});
const opts = { lowercase: true, normalize: true, separator: '-' as const };

describe('cleanValue', () => {
  it('normaliza acentos, espaços e caixa', () => {
    expect(cleanValue('  Promoção de Verão ', opts)).toBe('promocao-de-verao');
    expect(cleanValue('Dia das Mães', { ...opts, separator: '_' })).toBe(
      'dia_das_maes',
    );
    expect(
      cleanValue('Dia das Mães', {
        ...opts,
        normalize: false,
        lowercase: false,
      }),
    ).toBe('Dia das Mães');
  });
});

describe('normalizeBase', () => {
  it('adiciona https e recusa inválidos', () => {
    expect(normalizeBase('exemplo.com.br/promo')?.toString()).toBe(
      'https://exemplo.com.br/promo',
    );
    expect(normalizeBase('ftp://x.com')).toBeNull();
    expect(normalizeBase('nada')).toBeNull();
  });
});

describe('buildUtmUrl', () => {
  it('monta a URL na ordem padrão', () => {
    expect(
      buildUtmUrl('https://loja.com.br/', params({ content: 'Story 1' }), opts)
        .url,
    ).toBe(
      'https://loja.com.br/?utm_source=instagram&utm_medium=social&utm_campaign=black-friday&utm_content=story-1',
    );
  });
  it('mantém parâmetros e âncora existentes e troca UTMs antigas', () => {
    const r = buildUtmUrl(
      'https://loja.com.br/p?cor=azul&utm_source=velho#topo',
      params(),
      opts,
    );
    expect(r.url).toBe(
      'https://loja.com.br/p?cor=azul&utm_source=instagram&utm_medium=social&utm_campaign=black-friday#topo',
    );
  });
  it('avisa sobre campos faltando e maiúsculas', () => {
    const r = buildUtmUrl(
      'loja.com.br',
      params({ campaign: '', source: 'Instagram' }),
      { ...opts, lowercase: false },
    );
    expect(r.warnings).toHaveLength(2);
  });
  it('erro de URL', () => {
    expect(buildUtmUrl('', params(), opts).error).toBeDefined();
    expect(buildUtmUrl('http://', params(), opts).error).toBeDefined();
  });
});
