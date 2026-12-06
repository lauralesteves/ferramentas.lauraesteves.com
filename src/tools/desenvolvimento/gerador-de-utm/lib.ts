/** Montagem de URLs com parâmetros UTM. */

export interface UtmParams {
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  id: string;
}

export interface UtmOptions {
  /** Converte para minúsculas (o Google Analytics diferencia maiúsculas). */
  lowercase: boolean;
  /** Remove acentos e troca espaços pelo separador escolhido. */
  normalize: boolean;
  separator: '-' | '_';
}

export const UTM_KEYS: { key: keyof UtmParams; param: string }[] = [
  { key: 'source', param: 'utm_source' },
  { key: 'medium', param: 'utm_medium' },
  { key: 'campaign', param: 'utm_campaign' },
  { key: 'id', param: 'utm_id' },
  { key: 'term', param: 'utm_term' },
  { key: 'content', param: 'utm_content' },
];

export function cleanValue(value: string, options: UtmOptions): string {
  let v = value.trim();
  if (options.normalize) {
    v = v
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, options.separator);
  }
  if (options.lowercase) v = v.toLowerCase();
  return v;
}

/** Garante protocolo; "exemplo.com.br/pagina" vira "https://exemplo.com.br/pagina". */
export function normalizeBase(input: string): URL | null {
  const text = input.trim();
  if (!text) return null;
  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(text)
    ? text
    : `https://${text}`;
  try {
    const url = new URL(withProtocol);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.'))
      return null;
    return url;
  } catch {
    return null;
  }
}

export interface UtmResult {
  url: string;
  error?: string;
  warnings: string[];
}

export function buildUtmUrl(
  base: string,
  params: UtmParams,
  options: UtmOptions,
): UtmResult {
  const warnings: string[] = [];
  const url = normalizeBase(base);
  if (!base.trim())
    return { url: '', warnings, error: 'Informe o endereço da página.' };
  if (!url)
    return {
      url: '',
      warnings,
      error: 'Endereço inválido. Ex.: https://www.exemplo.com.br/promo',
    };

  // Remove UTMs antigas antes de aplicar as novas.
  for (const { param } of UTM_KEYS) url.searchParams.delete(param);
  for (const { key, param } of UTM_KEYS) {
    const value = cleanValue(params[key], options);
    if (value) url.searchParams.set(param, value);
  }

  const missing = (['source', 'medium', 'campaign'] as const).filter(
    (k) => !params[k].trim(),
  );
  if (missing.length) {
    const names = { source: 'origem', medium: 'mídia', campaign: 'campanha' };
    warnings.push(
      `Preencha ${missing.map((m) => names[m]).join(', ')}: são os campos que o Google Analytics usa para agrupar o tráfego.`,
    );
  }
  const raw = Object.values(params).join(' ');
  if (!options.lowercase && /[A-ZÀ-Ý]/.test(raw)) {
    warnings.push(
      'Há letras maiúsculas: "Instagram" e "instagram" viram fontes diferentes nos relatórios.',
    );
  }
  if (
    !options.normalize &&
    Object.values(params).some((v) => /\s/.test(v.trim()))
  ) {
    warnings.push('Há espaços nos valores: eles viram %20 ou + no link.');
  }
  if (url.protocol === 'http:') {
    warnings.push('O endereço usa http. Prefira https.');
  }
  return { url: url.toString(), warnings };
}

export const SOURCE_PRESETS: {
  label: string;
  source: string;
  medium: string;
}[] = [
  { label: 'Instagram (orgânico)', source: 'instagram', medium: 'social' },
  { label: 'Instagram (anúncio)', source: 'instagram', medium: 'paid_social' },
  { label: 'Facebook (anúncio)', source: 'facebook', medium: 'paid_social' },
  { label: 'WhatsApp', source: 'whatsapp', medium: 'social' },
  { label: 'Google Ads', source: 'google', medium: 'cpc' },
  { label: 'Newsletter', source: 'newsletter', medium: 'email' },
  { label: 'LinkedIn', source: 'linkedin', medium: 'social' },
  { label: 'TikTok', source: 'tiktok', medium: 'social' },
  { label: 'YouTube', source: 'youtube', medium: 'video' },
  { label: 'QR code impresso', source: 'qrcode', medium: 'offline' },
];
