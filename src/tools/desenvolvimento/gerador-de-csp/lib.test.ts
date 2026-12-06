import { describe, expect, it } from 'vitest';
import {
  analyze,
  buildOutputs,
  buildPolicy,
  type CspState,
  normalizeSource,
  PRESETS,
} from './lib';

const strict = () =>
  (PRESETS.find((p) => p.id === 'estrito') as (typeof PRESETS)[number]).state();

describe('normalizeSource', () => {
  it('coloca aspas onde precisa', () => {
    expect(normalizeSource('self')).toBe("'self'");
    expect(normalizeSource("'unsafe-inline'")).toBe("'unsafe-inline'");
    expect(normalizeSource('nonce-abc123')).toBe("'nonce-abc123'");
    expect(normalizeSource('sha256-xyz=')).toBe("'sha256-xyz='");
    expect(normalizeSource('https://cdn.exemplo.com')).toBe(
      'https://cdn.exemplo.com',
    );
  });
});

describe('buildPolicy', () => {
  it('monta na ordem das diretivas', () => {
    expect(buildPolicy(strict())).toBe(
      "default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
    );
  });
  it('mistura palavras-chave e fontes, sem repetir', () => {
    const state: CspState = {
      upgradeInsecure: false,
      directives: {
        'script-src': {
          keywords: ["'self'"],
          custom: 'self https://cdn.x.com, https://cdn.x.com',
        },
      },
    };
    expect(buildPolicy(state)).toBe("script-src 'self' https://cdn.x.com");
  });
  it("'none' vence as outras fontes", () => {
    const state: CspState = {
      upgradeInsecure: false,
      directives: {
        'object-src': { keywords: ["'none'", "'self'"], custom: '' },
      },
    };
    expect(buildPolicy(state)).toBe("object-src 'none'");
  });
});

describe('buildOutputs', () => {
  it('meta tag sem frame-ancestors', () => {
    const o = buildOutputs(strict(), false);
    expect(o.meta).not.toContain('frame-ancestors');
    expect(o.header.startsWith('Content-Security-Policy: ')).toBe(true);
    expect(o.nginx).toContain('always;');
  });
  it('modo report-only', () => {
    const o = buildOutputs(strict(), true);
    expect(o.header.startsWith('Content-Security-Policy-Report-Only:')).toBe(
      true,
    );
    expect(o.meta).toBe('');
  });
});

describe('analyze', () => {
  it('política estrita quase sem avisos', () => {
    expect(analyze(strict()).filter((w) => w.level !== 'info')).toEqual([]);
  });
  it('acusa unsafe-inline e unsafe-eval', () => {
    const state: CspState = {
      upgradeInsecure: false,
      directives: {
        'default-src': { keywords: ["'self'"], custom: '' },
        'script-src': {
          keywords: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          custom: '*',
        },
      },
    };
    const high = analyze(state).filter((w) => w.level === 'alto');
    expect(high).toHaveLength(3);
  });
});
