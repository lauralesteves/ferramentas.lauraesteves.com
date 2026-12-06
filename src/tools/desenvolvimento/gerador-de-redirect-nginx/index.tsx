import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatNumber } from '../../../lib/format';
import { Check } from '../_shared/b-ui';
import {
  buildNginx,
  defaultOptions,
  type Mode,
  type RedirectOptions,
  type Status,
} from './lib';

const EXAMPLE = `# origem destino [código]
/sobre-nos /quem-somos
/blog/post-antigo.html /blog/post-novo
/produtos?id=42 /loja/cafe-torrado
https://www.exemplo.com.br/contato.php /contato 302
/promocao https://loja.exemplo.com.br/ofertas`;

const MODE_HINT: Record<Mode, string> = {
  location: 'Um bloco location por regra, com return. Rápido e fácil de ler.',
  rewrite:
    'Uma linha rewrite por regra. Bom para colar dentro de um location existente.',
  map: 'Tabela map + um único if. O mais eficiente para centenas de redirecionamentos.',
};

export default function GeradorDeRedirectNginx() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [options, setOptions] = useState<RedirectOptions>(defaultOptions);
  const result = useMemo(() => buildNginx(input, options), [input, options]);
  const errors = result.issues.filter((i) => i.level === 'erro').length;

  const set = <K extends keyof RedirectOptions>(
    key: K,
    value: RedirectOptions[K],
  ) => setOptions((o) => ({ ...o, [key]: value }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Redirecionamentos">
          <div className="flex flex-col gap-3">
            <Field
              label="Uma regra por linha: origem destino"
              htmlFor={`${id}-in`}
              hint="Separe com espaço, tab, vírgula ou ->. Um código (301, 302, 307, 308) no fim da linha vale só para ela. Linhas com # são ignoradas."
            >
              <textarea
                id={`${id}-in`}
                className="input min-h-72 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".txt,.csv,text/plain,text/csv"
              label="Ou solte um .txt ou .csv com duas colunas"
              onFiles={async ([file]) => setInput(await file.text())}
            />
          </div>
        </Panel>
        <Panel title="Opções">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-text">Formato</span>
              <Segmented<Mode>
                label="Formato"
                value={options.mode}
                onChange={(v) => set('mode', v)}
                options={[
                  { value: 'location', label: 'location + return' },
                  { value: 'rewrite', label: 'rewrite' },
                  { value: 'map', label: 'map' },
                ]}
              />
              <p className="text-xs text-muted">{MODE_HINT[options.mode]}</p>
            </div>
            <Field label="Código padrão" htmlFor={`${id}-status`}>
              <select
                id={`${id}-status`}
                className="input"
                value={options.status}
                onChange={(e) =>
                  set('status', Number(e.target.value) as Status)
                }
              >
                <option value={301}>301: permanente</option>
                <option value={302}>302: temporário</option>
                <option value={307}>
                  307: temporário, mantém o método (POST)
                </option>
                <option value={308}>
                  308: permanente, mantém o método (POST)
                </option>
              </select>
            </Field>
            <div className="grid gap-2 sm:grid-cols-2">
              <Check
                label="Aceitar com ou sem barra no final"
                checked={options.trailingSlash}
                onChange={(v) => set('trailingSlash', v)}
              />
              <Check
                label="Ignorar maiúsculas na origem"
                checked={options.caseInsensitive}
                onChange={(v) => set('caseInsensitive', v)}
              />
              {options.mode === 'rewrite' && (
                <Check
                  label="Repassar a query string original"
                  hint="Desmarcado, adiciona ? ao fim do destino."
                  checked={options.keepQuery}
                  onChange={(v) => set('keepQuery', v)}
                />
              )}
            </div>
          </div>
        </Panel>
      </div>

      <Panel
        title="Configuração do Nginx"
        actions={
          <>
            <CopyButton value={result.config} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!result.config}
              onClick={() => downloadText(result.config, 'redirects.conf')}
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text" aria-live="polite">
            {formatNumber(result.rules.length)}{' '}
            {result.rules.length === 1 ? 'regra gerada' : 'regras geradas'}
            {errors > 0 && (
              <span className="text-danger">
                {' '}
                · {errors}{' '}
                {errors === 1 ? 'linha ignorada' : 'linhas ignoradas'}
              </span>
            )}
          </p>
          {result.issues.length > 0 && (
            <ul className="flex max-h-48 flex-col gap-1 overflow-auto text-sm">
              {result.issues.map((issue) => (
                <li
                  key={`${issue.line}-${issue.message}`}
                  className={
                    issue.level === 'erro' ? 'text-danger' : 'text-amber'
                  }
                >
                  {issue.line ? `Linha ${issue.line}: ` : ''}
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
          <label htmlFor={`${id}-out`} className="sr-only">
            Configuração gerada
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-96 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={result.config}
          />
          <p className="text-xs text-muted">
            Teste com <code className="font-mono">nginx -t</code> e recarregue
            com <code className="font-mono">nginx -s reload</code>.
            {options.mode === 'map' &&
              ' Com query string na origem, o map compara o endereço completo ($request_uri).'}
          </p>
        </div>
      </Panel>
    </div>
  );
}
