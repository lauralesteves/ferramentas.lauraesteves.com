import { expect, describe as group, it } from 'vitest';
import {
  chmodCommand,
  describe,
  fromOctal,
  fromSymbolic,
  shellQuote,
  toChmodSymbolic,
  toOctal,
  toSymbolic,
  warnings,
} from './lib';

const p = (octal: string) => {
  const perms = fromOctal(octal);
  if (!perms) throw new Error(octal);
  return perms;
};

group('octal e simbólico', () => {
  it('converte 755 e 644', () => {
    expect(toSymbolic(p('755'))).toBe('rwxr-xr-x');
    expect(toSymbolic(p('644'))).toBe('rw-r--r--');
    expect(toOctal(p('0644'))).toBe('644');
    expect(toOctal(p('644'), true)).toBe('0644');
  });
  it('bits especiais', () => {
    expect(toSymbolic(p('4755'))).toBe('rwsr-xr-x');
    expect(toSymbolic(p('2644'))).toBe('rw-r-Sr--');
    expect(toSymbolic(p('1777'))).toBe('rwxrwxrwt');
    expect(toSymbolic(p('1776'))).toBe('rwxrwxrwT');
    expect(toOctal(p('4755'))).toBe('4755');
  });
  it('ida e volta pelo simbólico', () => {
    for (const o of ['000', '777', '4755', '2775', '1777', '640', '7000']) {
      const back = fromSymbolic(toSymbolic(p(o)));
      expect(back && toOctal(back, true)).toBe(o.padStart(4, '0'));
    }
    expect(
      fromSymbolic('drwxr-xr-x') &&
        toOctal(fromSymbolic('drwxr-xr-x') as never),
    ).toBe('755');
  });
  it('rejeita inválidos', () => {
    expect(fromOctal('888')).toBeNull();
    expect(fromOctal('75')).toBeNull();
    expect(fromSymbolic('rwxrwxrw')).toBeNull();
    expect(fromSymbolic('rwxrwxrws')).toBeNull();
  });
});

group('comando', () => {
  it('gera o comando', () => {
    expect(chmodCommand(p('755'), 'deploy.sh')).toBe('chmod 755 deploy.sh');
    expect(chmodCommand(p('2775'), 'equipe', { recursive: true })).toBe(
      'chmod -R 2775 equipe',
    );
    expect(chmodCommand(p('4755'), 'x', { symbolic: true })).toBe(
      'chmod u=rwxs,g=rx,o=rx x',
    );
    expect(toChmodSymbolic(p('600'))).toBe('u=rw,g=,o=');
  });
  it('protege nomes com espaço', () => {
    expect(shellQuote('meu arquivo.txt')).toBe("'meu arquivo.txt'");
    expect(shellQuote("it's")).toBe("'it'\\''s'");
  });
});

group('textos', () => {
  it('descreve', () => {
    expect(describe(p('750'))).toEqual([
      'O dono pode ler, gravar e executar.',
      'O grupo pode ler e executar.',
      'Os outros usuários não têm nenhuma permissão.',
    ]);
    expect(describe(p('004'))[2]).toBe('Os outros usuários podem ler.');
  });
  it('avisa sobre 777', () => {
    expect(warnings(p('777')).length).toBeGreaterThan(0);
    expect(warnings(p('644'))).toEqual([]);
  });
});
