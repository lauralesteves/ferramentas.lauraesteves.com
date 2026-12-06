import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { Check, ErrorBox, WarningBox } from '../_shared/b-ui';
import {
  buildUtmUrl,
  SOURCE_PRESETS,
  UTM_KEYS,
  type UtmOptions,
  type UtmParams,
} from './lib';

const FIELDS: {
  key: keyof UtmParams;
  label: string;
  hint: string;
  placeholder: string;
  required?: boolean;
}[] = [
  {
    key: 'source',
    label: 'Origem (utm_source)',
    hint: 'De onde vem o clique: instagram, google, newsletter.',
    placeholder: 'instagram',
    required: true,
  },
  {
    key: 'medium',
    label: 'Mídia (utm_medium)',
    hint: 'Tipo de canal: social, cpc, email.',
    placeholder: 'social',
    required: true,
  },
  {
    key: 'campaign',
    label: 'Campanha (utm_campaign)',
    hint: 'Nome da ação: black-friday, lancamento-curso.',
    placeholder: 'black-friday',
    required: true,
  },
  {
    key: 'id',
    label: 'ID da campanha (utm_id)',
    hint: 'Opcional. Usado para importar custos.',
    placeholder: 'bf2026',
  },
  {
    key: 'term',
    label: 'Termo (utm_term)',
    hint: 'Opcional. Palavra-chave de anúncios pagos.',
    placeholder: 'tenis corrida',
  },
  {
    key: 'content',
    label: 'Conteúdo (utm_content)',
    hint: 'Opcional. Diferencia anúncios ou links do mesmo post.',
    placeholder: 'story-1',
  },
];

export default function GeradorDeUtm() {
  const id = useId();
  const [base, setBase] = useState('https://www.exemplo.com.br/promocao');
  const [params, setParams] = useState<UtmParams>({
    source: 'instagram',
    medium: 'social',
    campaign: 'Promoção de Verão',
    term: '',
    content: '',
    id: '',
  });
  const [options, setOptions] = useState<UtmOptions>({
    lowercase: true,
    normalize: true,
    separator: '-',
  });

  const result = useMemo(
    () => buildUtmUrl(base, params, options),
    [base, params, options],
  );
  const applied = useMemo(() => {
    if (!result.url) return [];
    const url = new URL(result.url);
    return UTM_KEYS.map(
      ({ param }) => [param, url.searchParams.get(param)] as const,
    ).filter(([, v]) => v);
  }, [result.url]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Página de destino">
          <Field label="Endereço (URL)" htmlFor={`${id}-base`}>
            <input
              id={`${id}-base`}
              className="input font-mono"
              type="url"
              inputMode="url"
              spellCheck={false}
              value={base}
              onChange={(e) => setBase(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel title="Parâmetros">
          <Field label="Atalho de origem e mídia" htmlFor={`${id}-preset`}>
            <select
              id={`${id}-preset`}
              className="input"
              value=""
              onChange={(e) => {
                const preset = SOURCE_PRESETS[Number(e.target.value)];
                if (preset) {
                  setParams((p) => ({
                    ...p,
                    source: preset.source,
                    medium: preset.medium,
                  }));
                }
              }}
            >
              <option value="">Escolha para preencher…</option>
              {SOURCE_PRESETS.map((p, i) => (
                <option key={p.label} value={i}>
                  {p.label} ({p.source} / {p.medium})
                </option>
              ))}
            </select>
          </Field>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <Field
                key={f.key}
                label={`${f.label}${f.required ? ' *' : ''}`}
                htmlFor={`${id}-${f.key}`}
                hint={f.hint}
              >
                <input
                  id={`${id}-${f.key}`}
                  className="input"
                  value={params[f.key]}
                  placeholder={f.placeholder}
                  aria-required={f.required}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, [f.key]: e.target.value }))
                  }
                />
              </Field>
            ))}
          </div>
        </Panel>
        <Panel title="Padronização">
          <div className="flex flex-col gap-3">
            <Check
              label="Tudo em minúsculas"
              checked={options.lowercase}
              onChange={(v) => setOptions((o) => ({ ...o, lowercase: v }))}
            />
            <Check
              label="Tirar acentos e trocar espaços"
              checked={options.normalize}
              onChange={(v) => setOptions((o) => ({ ...o, normalize: v }))}
            />
            {options.normalize && (
              <Segmented<'-' | '_'>
                label="Separador no lugar dos espaços"
                value={options.separator}
                onChange={(v) => setOptions((o) => ({ ...o, separator: v }))}
                options={[
                  { value: '-', label: 'hífen (-)' },
                  { value: '_', label: 'sublinhado (_)' },
                ]}
              />
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Link com UTM" actions={<CopyButton value={result.url} />}>
        <div className="flex flex-col gap-3" aria-live="polite">
          {result.error ? (
            <ErrorBox>{result.error}</ErrorBox>
          ) : (
            <>
              <label htmlFor={`${id}-out`} className="sr-only">
                Link gerado
              </label>
              <textarea
                id={`${id}-out`}
                className="input !min-h-28 break-all font-mono text-sm"
                readOnly
                value={result.url}
              />
              <dl className="divide-y divide-line rounded-xl border border-line bg-bg text-sm">
                {applied.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex flex-wrap justify-between gap-2 px-3 py-2"
                  >
                    <dt className="font-mono text-muted">{k}</dt>
                    <dd className="font-mono text-cyan">{v}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {result.warnings.map((w) => (
            <WarningBox key={w}>{w}</WarningBox>
          ))}
          <p className="text-xs text-muted">
            Use sempre os mesmos nomes de origem e mídia para os relatórios do
            Google Analytics agruparem certinho.
          </p>
        </div>
      </Panel>
    </div>
  );
}
