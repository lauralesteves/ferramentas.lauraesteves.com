import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { OkBox } from '../_shared/b-ui';
import { YamlIssues } from '../_shared/b-YamlIssues';
import { validateYaml } from './lib';

const EXAMPLE = `# Configuração do serviço
servico:
  nome: loja-virtual
  porta: 8080
  ambientes:
    - producao
    - homologacao
  banco:
    host: localhost
     usuario: admin
    senha: \${SENHA_DO_BANCO}
`;

type Indent = '2' | '4';

export default function ValidadorDeYaml() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [indent, setIndent] = useState<Indent>('2');
  const result = useMemo(
    () => validateYaml(input, Number(indent)),
    [input, indent],
  );
  const empty = !input.trim();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="YAML">
        <div className="flex flex-col gap-3">
          <Field
            label="Cole o YAML"
            htmlFor={`${id}-in`}
            hint="Use espaços para indentar. Vários documentos podem ser separados por ---."
          >
            <textarea
              id={`${id}-in`}
              className="input min-h-96 font-mono text-sm"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
          <FileDrop
            accept=".yaml,.yml,text/yaml"
            label="Ou solte um arquivo .yaml"
            onFiles={async ([file]) => setInput(await file.text())}
          />
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Resultado">
          <div className="flex flex-col gap-3" aria-live="polite">
            {empty ? (
              <p className="text-sm text-muted">Cole um YAML para validar.</p>
            ) : result.valid ? (
              <OkBox>
                YAML válido
                {result.warnings.length
                  ? `, com ${result.warnings.length} aviso(s).`
                  : '.'}
              </OkBox>
            ) : (
              <p className="text-sm font-semibold text-danger">
                {result.errors.length === 1
                  ? 'Encontramos 1 erro.'
                  : `Encontramos ${result.errors.length} erros.`}
              </p>
            )}
            <YamlIssues
              text={input}
              issues={[...result.errors, ...result.warnings]}
            />
            {!empty && (
              <StatGrid>
                <Stat label="Linhas" value={formatNumber(result.lines)} />
                <Stat
                  label="Documentos"
                  value={formatNumber(result.documents)}
                />
                <Stat label="Chaves" value={formatNumber(result.keys)} />
                <Stat label="Profundidade" value={formatNumber(result.depth)} />
              </StatGrid>
            )}
            {result.rootTypes.length > 0 && (
              <p className="text-xs text-muted">
                Tipo da raiz: {result.rootTypes.join(', ')}
              </p>
            )}
          </div>
        </Panel>

        {result.formatted && (
          <Panel
            title="YAML formatado"
            actions={<CopyButton value={result.formatted} />}
          >
            <div className="flex flex-col gap-3">
              <Segmented<Indent>
                label="Indentação"
                value={indent}
                onChange={setIndent}
                options={[
                  { value: '2', label: '2 espaços' },
                  { value: '4', label: '4 espaços' },
                ]}
              />
              <label htmlFor={`${id}-out`} className="sr-only">
                YAML formatado
              </label>
              <textarea
                id={`${id}-out`}
                className="input min-h-60 font-mono text-sm"
                readOnly
                spellCheck={false}
                value={result.formatted}
              />
              <p className="text-xs text-muted">
                Comentários não são mantidos na versão formatada.
              </p>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
