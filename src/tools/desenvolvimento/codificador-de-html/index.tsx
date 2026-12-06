import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import {
  decodeHtml,
  type EncodeScope,
  type EntityStyle,
  encodeHtml,
  stripTags,
} from './lib';

type Mode = 'encode' | 'decode' | 'strip';

export default function CodificadorDeHtml() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('encode');
  const [scope, setScope] = useState<EncodeScope>('essenciais');
  const [style, setStyle] = useState<EntityStyle>('nome');
  const [input, setInput] = useState(
    '<p class="aviso">Promoção: café & pão de queijo por R$ 9,90 — “imperdível”!</p>',
  );

  const output = useMemo(() => {
    if (mode === 'encode') return encodeHtml(input, { scope, style });
    if (mode === 'decode') return decodeHtml(input);
    return stripTags(input);
  }, [input, mode, scope, style]);

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Opções">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Operação"
            value={mode}
            options={[
              { value: 'encode', label: 'Escapar' },
              { value: 'decode', label: 'Desescapar' },
              { value: 'strip', label: 'Só o texto' },
            ]}
            onChange={setMode}
          />
          {mode === 'encode' && (
            <>
              <Segmented
                label="O que escapar"
                value={scope}
                options={[
                  { value: 'essenciais', label: '& < > " \'' },
                  { value: 'nao-ascii', label: '+ acentos e símbolos' },
                  { value: 'tudo', label: '+ toda pontuação' },
                ]}
                onChange={setScope}
              />
              <Segmented
                label="Formato das entidades"
                value={style}
                options={[
                  { value: 'nome', label: '&eacute;' },
                  { value: 'decimal', label: '&#233;' },
                  { value: 'hex', label: '&#xE9;' },
                ]}
                onChange={setStyle}
              />
            </>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">
          {mode === 'encode'
            ? 'Escapar o essencial já basta para mostrar texto com segurança dentro de HTML. Os outros modos ajudam em e-mails e sistemas antigos que não lidam bem com UTF-8.'
            : mode === 'decode'
              ? 'Converte &amp;, &eacute;, &#233;, &#xE9; e afins de volta para caracteres.'
              : 'Remove tags, scripts e estilos e devolve o texto legível.'}
        </p>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Entrada">
          <Field
            label={mode === 'encode' ? 'Texto ou HTML' : 'HTML com entidades'}
            htmlFor={`${id}-in`}
          >
            <textarea
              id={`${id}-in`}
              className="input min-h-64 font-mono text-sm"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel
          title="Resultado"
          actions={
            <>
              <CopyButton value={output} />
              {mode !== 'strip' && (
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 !px-3 text-sm"
                  onClick={() => {
                    setMode(mode === 'encode' ? 'decode' : 'encode');
                    setInput(output);
                  }}
                  disabled={!output}
                >
                  Inverter
                </button>
              )}
            </>
          }
        >
          <label htmlFor={`${id}-out`} className="sr-only">
            Resultado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-64 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={output}
            aria-live="polite"
          />
        </Panel>
      </div>
    </div>
  );
}
