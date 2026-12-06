import QRCode from 'qrcode';
import { type InputHTMLAttributes, useEffect, useId, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { downloadBlob, downloadText } from '../../../lib/download';
import { formatCurrency, parseNumber } from '../../../lib/format';
import { contrastRatio, hexToRgb } from '../_shared/color';
import {
  emailPayload,
  normalizePixKey,
  PIX_KEY_TYPES,
  type PixKeyType,
  phonePayload,
  pixPayload,
  validatePixKey,
  type WifiSecurity,
  wifiPayload,
} from './payloads';

type Kind = 'link' | 'texto' | 'wifi' | 'email' | 'telefone' | 'pix';
type Ecc = 'L' | 'M' | 'Q' | 'H';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'link', label: 'Link' },
  { value: 'texto', label: 'Texto' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'email', label: 'E-mail' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'pix', label: 'Pix' },
];

const ECC: { value: Ecc; label: string }[] = [
  { value: 'L', label: 'Baixa (7%)' },
  { value: 'M', label: 'Média (15%)' },
  { value: 'Q', label: 'Alta (25%)' },
  { value: 'H', label: 'Máxima (30%)' },
];

const SECURITY: { value: WifiSecurity; label: string }[] = [
  { value: 'WPA', label: 'WPA/WPA2/WPA3' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'Sem senha' },
];

const PNG_SIZES = ['256', '512', '1024', '2048'];

export default function GeradorDeQrCode() {
  const id = useId();
  const [kind, setKind] = useState<Kind>('link');

  const [link, setLink] = useState('https://ferramentas.lauraesteves.com');
  const [text, setText] = useState('');
  const [ssid, setSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [security, setSecurity] = useState<WifiSecurity>('WPA');
  const [hidden, setHidden] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [phone, setPhone] = useState('');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('email');
  const [pixKey, setPixKey] = useState('');
  const [pixName, setPixName] = useState('');
  const [pixCity, setPixCity] = useState('');
  const [pixAmount, setPixAmount] = useState('');
  const [pixTxid, setPixTxid] = useState('');
  const [pixDescription, setPixDescription] = useState('');

  const [dark, setDark] = useState('#0f0f1a');
  const [light, setLight] = useState('#ffffff');
  const [transparent, setTransparent] = useState(false);
  const [margin, setMargin] = useState(2);
  const [ecc, setEcc] = useState<Ecc>('M');
  const [pngSize, setPngSize] = useState('1024');

  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');

  // Conteúdo final do QR, ou mensagem do que falta preencher.
  let content = '';
  let missing = '';
  const normalizedKey = normalizePixKey(pixKey, pixKeyType);
  const pixKeyError =
    pixKey.trim() === '' ? null : validatePixKey(normalizedKey, pixKeyType);
  const amount = parseNumber(pixAmount);

  switch (kind) {
    case 'link': {
      const raw = link.trim();
      content =
        raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw) ? `https://${raw}` : raw;
      if (!content) missing = 'Digite o link.';
      break;
    }
    case 'texto':
      content = text;
      if (!content.trim()) missing = 'Digite o texto.';
      break;
    case 'wifi':
      content = ssid
        ? wifiPayload({ ssid, password: wifiPass, security, hidden })
        : '';
      if (!ssid) missing = 'Informe o nome da rede (SSID).';
      break;
    case 'email':
      content = emailTo.trim()
        ? emailPayload({ to: emailTo, subject: emailSubject, body: emailBody })
        : '';
      if (!content) missing = 'Informe o e-mail de destino.';
      break;
    case 'telefone':
      content = phone.replace(/\D/g, '') ? phonePayload(phone) : '';
      if (!content) missing = 'Informe o telefone com DDD.';
      break;
    case 'pix':
      if (!pixKey.trim()) missing = 'Informe a chave Pix.';
      else if (pixKeyError) missing = pixKeyError;
      else if (!pixName.trim()) missing = 'Informe o nome de quem recebe.';
      else if (!pixCity.trim()) missing = 'Informe a cidade de quem recebe.';
      else if (pixAmount.trim() && !(amount > 0)) missing = 'Valor inválido.';
      else {
        content = pixPayload({
          key: normalizedKey,
          name: pixName,
          city: pixCity,
          amount: pixAmount.trim() ? amount : undefined,
          txid: pixTxid,
          description: pixDescription,
        });
      }
      break;
  }

  const lightColor = transparent ? '#ffffff00' : light;
  const options = {
    errorCorrectionLevel: ecc,
    margin,
    color: { dark, light: lightColor },
  };

  useEffect(() => {
    if (!content) {
      setSvg('');
      setError('');
      return;
    }
    let cancelled = false;
    QRCode.toString(content, {
      type: 'svg',
      errorCorrectionLevel: ecc,
      margin,
      color: { dark, light: lightColor },
    })
      .then((out) => {
        if (cancelled) return;
        setSvg(out);
        setError('');
      })
      .catch(() => {
        if (cancelled) return;
        setSvg('');
        setError(
          'Conteúdo grande demais para um QR code. Encurte o texto ou baixe a correção de erro.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [content, ecc, margin, dark, lightColor]);

  const darkRgb = hexToRgb(dark);
  const lightRgb = hexToRgb(light);
  const lowContrast =
    darkRgb && lightRgb && !transparent && contrastRatio(darkRgb, lightRgb) < 3;
  const inverted =
    darkRgb &&
    lightRgb &&
    !transparent &&
    darkRgb.r + darkRgb.g + darkRgb.b > lightRgb.r + lightRgb.g + lightRgb.b;

  const downloadPng = async () => {
    const url = await QRCode.toDataURL(content, {
      ...options,
      width: Number(pngSize),
    });
    const blob = await (await fetch(url)).blob();
    downloadBlob(blob, `qr-code-${kind}.png`);
  };

  const svgSrc = svg
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    : '';

  const input = (
    key: string,
    label: string,
    value: string,
    set: (v: string) => void,
    extra: InputHTMLAttributes<HTMLInputElement> = {},
    hint?: string,
  ) => (
    <Field label={label} htmlFor={`${id}-${key}`} hint={hint}>
      <input
        id={`${id}-${key}`}
        className="input"
        value={value}
        onChange={(e) => set(e.target.value)}
        {...extra}
      />
    </Field>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="Conteúdo">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Tipo de QR code"
              value={kind}
              options={KINDS}
              onChange={setKind}
            />

            {kind === 'link' &&
              input('link', 'Endereço (URL)', link, setLink, {
                type: 'url',
                inputMode: 'url',
                placeholder: 'https://exemplo.com.br',
              })}

            {kind === 'texto' && (
              <Field
                label="Texto"
                htmlFor={`${id}-texto`}
                hint={`${text.length} caracteres`}
              >
                <textarea
                  id={`${id}-texto`}
                  className="input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </Field>
            )}

            {kind === 'wifi' && (
              <>
                {input('ssid', 'Nome da rede (SSID)', ssid, setSsid, {
                  autoComplete: 'off',
                })}
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-text">
                    Segurança
                  </span>
                  <Segmented
                    label="Segurança"
                    value={security}
                    options={SECURITY}
                    onChange={setSecurity}
                  />
                </div>
                {security !== 'nopass' &&
                  input('wifipass', 'Senha', wifiPass, setWifiPass, {
                    autoComplete: 'off',
                    spellCheck: false,
                  })}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hidden}
                    onChange={(e) => setHidden(e.target.checked)}
                  />
                  Rede oculta
                </label>
              </>
            )}

            {kind === 'email' && (
              <>
                {input('to', 'Para (e-mail)', emailTo, setEmailTo, {
                  type: 'email',
                  inputMode: 'email',
                })}
                {input(
                  'subject',
                  'Assunto (opcional)',
                  emailSubject,
                  setEmailSubject,
                )}
                <Field label="Mensagem (opcional)" htmlFor={`${id}-body`}>
                  <textarea
                    id={`${id}-body`}
                    className="input"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                  />
                </Field>
              </>
            )}

            {kind === 'telefone' &&
              input(
                'phone',
                'Telefone',
                phone,
                setPhone,
                {
                  type: 'tel',
                  inputMode: 'tel',
                  placeholder: '(11) 91234-5678',
                },
                'Números com DDD ganham +55 automaticamente. Para outro país, comece com +.',
              )}

            {kind === 'pix' && (
              <>
                <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <Field label="Tipo de chave" htmlFor={`${id}-pixtype`}>
                    <select
                      id={`${id}-pixtype`}
                      className="input"
                      value={pixKeyType}
                      onChange={(e) =>
                        setPixKeyType(e.target.value as PixKeyType)
                      }
                    >
                      {PIX_KEY_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {input('pixkey', 'Chave Pix', pixKey, setPixKey, {
                    autoComplete: 'off',
                    spellCheck: false,
                    'aria-invalid': Boolean(pixKeyError),
                  })}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {input(
                    'pixname',
                    'Nome de quem recebe',
                    pixName,
                    setPixName,
                    { maxLength: 60 },
                    'Até 25 letras, sem acentos.',
                  )}
                  {input(
                    'pixcity',
                    'Cidade',
                    pixCity,
                    setPixCity,
                    { maxLength: 40 },
                    'Até 15 letras, sem acentos.',
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {input(
                    'pixamount',
                    'Valor em R$ (opcional)',
                    pixAmount,
                    setPixAmount,
                    { inputMode: 'decimal', placeholder: '0,00' },
                    amount > 0
                      ? formatCurrency(amount)
                      : 'Vazio: quem paga digita o valor.',
                  )}
                  {input(
                    'pixtxid',
                    'Identificador (opcional)',
                    pixTxid,
                    setPixTxid,
                    { maxLength: 25 },
                    'Letras e números, até 25. Aparece no seu extrato.',
                  )}
                </div>
                {input(
                  'pixdesc',
                  'Descrição (opcional)',
                  pixDescription,
                  setPixDescription,
                  { maxLength: 50 },
                )}
              </>
            )}
          </div>
        </Panel>

        <Panel title="Aparência">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cor dos módulos" htmlFor={`${id}-dark`}>
              <div className="flex gap-2">
                <input
                  id={`${id}-dark`}
                  type="color"
                  className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1"
                  value={dark}
                  onChange={(e) => setDark(e.target.value)}
                />
                <span className="self-center font-mono text-sm text-muted">
                  {dark}
                </span>
              </div>
            </Field>
            <Field label="Cor de fundo" htmlFor={`${id}-light`}>
              <div className="flex gap-2">
                <input
                  id={`${id}-light`}
                  type="color"
                  className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1 disabled:opacity-40"
                  value={light}
                  disabled={transparent}
                  onChange={(e) => setLight(e.target.value)}
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={transparent}
                    onChange={(e) => setTransparent(e.target.checked)}
                  />
                  Transparente
                </label>
              </div>
            </Field>
            <Field
              label={`Margem: ${margin} ${margin === 1 ? 'módulo' : 'módulos'}`}
              htmlFor={`${id}-margin`}
            >
              <input
                id={`${id}-margin`}
                type="range"
                min={0}
                max={10}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
              />
            </Field>
            <Field
              label="Correção de erro"
              htmlFor={`${id}-ecc`}
              hint="Mais correção aguenta sujeira e logos por cima, mas deixa o código mais denso."
            >
              <select
                id={`${id}-ecc`}
                className="input"
                value={ecc}
                onChange={(e) => setEcc(e.target.value as Ecc)}
              >
                {ECC.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {(lowContrast || inverted) && (
            <p role="alert" className="mt-3 text-sm text-amber">
              {inverted
                ? 'Módulos mais claros que o fundo: muitos leitores não conseguem ler QR codes invertidos.'
                : 'Pouco contraste entre as cores: o QR code pode não ser lido.'}
            </p>
          )}
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="QR code">
          <div aria-live="polite">
            {svgSrc ? (
              <div
                className="mx-auto flex aspect-square w-full max-w-sm items-center justify-center rounded-2xl border border-line p-3"
                style={{
                  background: transparent
                    ? 'repeating-conic-gradient(#2a2a44 0% 25%, #1a1a2e 0% 50%) 0 0 / 20px 20px'
                    : light,
                }}
              >
                <img
                  src={svgSrc}
                  alt={`QR code do tipo ${KINDS.find((k) => k.value === kind)?.label}`}
                  className="h-full w-full"
                />
              </div>
            ) : (
              <div className="mx-auto flex aspect-square w-full max-w-sm items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">
                <span className={error ? 'text-danger' : undefined}>
                  {error ||
                    missing ||
                    'Preencha os dados para gerar o QR code.'}
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-2">
            <Field label="Tamanho do PNG" htmlFor={`${id}-size`}>
              <select
                id={`${id}-size`}
                className="input"
                value={pngSize}
                onChange={(e) => setPngSize(e.target.value)}
              >
                {PNG_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}×{s} px
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!svg}
              onClick={downloadPng}
            >
              Baixar PNG
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!svg}
              onClick={() =>
                downloadText(svg, `qr-code-${kind}.svg`, 'image/svg+xml')
              }
            >
              Baixar SVG
            </button>
          </div>
        </Panel>

        {kind === 'pix' && content && (
          <Panel
            title="Pix copia e cola"
            actions={<CopyButton value={content} />}
          >
            <p className="break-all rounded-xl border border-line bg-bg p-3 font-mono text-xs text-text">
              {content}
            </p>
            <p className="mt-2 text-xs text-muted">
              QR code estático: pode ser pago várias vezes. Teste com um valor
              pequeno no app do seu banco antes de divulgar.
            </p>
          </Panel>
        )}

        {kind !== 'pix' && content && (
          <Panel
            title="Conteúdo codificado"
            actions={<CopyButton value={content} />}
          >
            <p className="max-h-40 overflow-y-auto break-all rounded-xl border border-line bg-bg p-3 font-mono text-xs text-text">
              {content}
            </p>
          </Panel>
        )}
      </div>
    </div>
  );
}
