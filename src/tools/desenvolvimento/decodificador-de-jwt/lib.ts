import { Base64Error, decodeToText } from '../_shared/a-base64';

export type JwtResult =
  | {
      ok: true;
      header: Record<string, unknown>;
      payload: unknown;
      signature: string;
    }
  | { ok: false; error: string };

function decodePart(part: string, name: string): unknown {
  let text: string | null;
  try {
    text = decodeToText(part);
  } catch (error) {
    throw new Error(
      `${name}: Base64URL inválido. ${error instanceof Base64Error ? error.message : ''}`.trim(),
    );
  }
  if (text === null) throw new Error(`${name}: o conteúdo não é texto UTF-8.`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${name}: o conteúdo decodificado não é JSON.`);
  }
}

export function decodeJwt(input: string): JwtResult {
  const token = input.trim().replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length === 5)
    return {
      ok: false,
      error:
        'Este token tem 5 partes: é um JWE (criptografado). O conteúdo só pode ser lido com a chave.',
    };
  if (parts.length !== 3)
    return {
      ok: false,
      error: `Um JWT tem 3 partes separadas por ponto; este tem ${parts.length}.`,
    };
  try {
    const header = decodePart(parts[0], 'Cabeçalho');
    if (!header || typeof header !== 'object' || Array.isArray(header))
      throw new Error('Cabeçalho: deveria ser um objeto JSON.');
    const payload = decodePart(parts[1], 'Payload');
    return {
      ok: true,
      header: header as Record<string, unknown>,
      payload,
      signature: parts[2],
    };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}

export const CLAIMS: Record<string, string> = {
  iss: 'Emissor',
  sub: 'Assunto (usuário)',
  aud: 'Público',
  exp: 'Expira em',
  nbf: 'Válido a partir de',
  iat: 'Emitido em',
  jti: 'ID do token',
  name: 'Nome',
  email: 'E-mail',
  scope: 'Escopo',
  roles: 'Papéis',
  azp: 'Parte autorizada',
  sid: 'Sessão',
  auth_time: 'Autenticado em',
};

export const TIME_CLAIMS = ['exp', 'nbf', 'iat', 'auth_time'];

export type JwtStatus =
  | { kind: 'expired'; at: number }
  | { kind: 'not-yet'; at: number }
  | { kind: 'valid'; until?: number };

/** Situação do token pelo relógio (`now` em ms). Datas do JWT são em segundos. */
export function jwtStatus(payload: unknown, now: number): JwtStatus {
  const p = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;
  const exp = typeof p.exp === 'number' ? p.exp * 1000 : undefined;
  const nbf = typeof p.nbf === 'number' ? p.nbf * 1000 : undefined;
  if (exp !== undefined && now >= exp) return { kind: 'expired', at: exp };
  if (nbf !== undefined && now < nbf) return { kind: 'not-yet', at: nbf };
  return { kind: 'valid', until: exp };
}

/** Duração legível em pt-BR (ex.: "2 dias, 3 h e 5 min"). */
export function humanDuration(ms: number): string {
  let s = Math.round(Math.abs(ms) / 1000);
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  const parts: string[] = [];
  if (d) parts.push(`${d} dia${d === 1 ? '' : 's'}`);
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (!d && !h && (s || parts.length === 0)) parts.push(`${s} s`);
  return parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
    : parts[0];
}

export const ALG_INFO: Record<string, string> = {
  HS256: 'HMAC com SHA-256 (chave secreta compartilhada)',
  HS384: 'HMAC com SHA-384 (chave secreta compartilhada)',
  HS512: 'HMAC com SHA-512 (chave secreta compartilhada)',
  RS256: 'RSA PKCS#1 com SHA-256 (chave pública/privada)',
  RS384: 'RSA PKCS#1 com SHA-384',
  RS512: 'RSA PKCS#1 com SHA-512',
  PS256: 'RSA-PSS com SHA-256',
  ES256: 'ECDSA P-256 com SHA-256',
  ES384: 'ECDSA P-384 com SHA-384',
  ES512: 'ECDSA P-521 com SHA-512',
  EdDSA: 'Ed25519 / Ed448',
  none: 'sem assinatura: qualquer um pode forjar este token',
};
