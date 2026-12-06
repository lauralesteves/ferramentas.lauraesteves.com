import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { ErrorBox } from '../_shared/b-ui';
import { YamlIssues } from '../_shared/b-YamlIssues';
import { convert, type Direction } from './lib';

const YAML_EXAMPLE = `# Pedido de exemplo
pedido: 1024
cliente:
  nome: Ana Souza
  cidade: São Paulo
itens:
  - produto: Café torrado
    quantidade: 2
    preco: 24.9
  - produto: Pão de queijo
    quantidade: 1
    preco: 18.5
pago: true
observacao: ~
`;

const JSON_EXAMPLE = `{
  "pedido": 1024,
  "cliente": { "nome": "Ana Souza", "cidade": "São Paulo" },
  "itens": [
    { "produto": "Café torrado", "quantidade": 2, "preco": 24.9 },
    { "produto": "Pão de queijo", "quantidade": 1, "preco": 18.5 }
  ],
  "pago": true,
  "observacao": null
}`;

type Indent = '2' | '4' | '0';

export default function YamlParaJson() {
  const id = useId();
  const [direction, setDirection] = useState<Direction>('yaml-json');
  const [input, setInput] = useState(YAML_EXAMPLE);
  const [indent, setIndent] = useState<Indent>('2');
  const result = useMemo(
    () => convert(input, direction, Number(indent)),
    [input, direction, indent],
  );

  const fromYaml = direction === 'yaml-json';
  const sourceName = fromYaml ? 'YAML' : 'JSON';
  const targetName = fromYaml ? 'JSON' : 'YAML';

  const changeDirection = (next: Direction) => {
    if (next === direction) return;
    // Leva o resultado atual para a entrada, se houver.
    if (result.output) setInput(result.output);
    else setInput(next === 'yaml-json' ? YAML_EXAMPLE : JSON_EXAMPLE);
    if (next === 'json-yaml' && indent === '0') setIndent('2');
    setDirection(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Direction>
          label="Direção da conversão"
          value={direction}
          onChange={changeDirection}
          options={[
            { value: 'yaml-json', label: 'YAML → JSON' },
            { value: 'json-yaml', label: 'JSON → YAML' },
          ]}
        />
        <Segmented<Indent>
          label="Indentação"
          value={indent}
          onChange={setIndent}
          options={[
            { value: '2', label: '2 espaços' },
            { value: '4', label: '4 espaços' },
            ...(fromYaml ? [{ value: '0' as Indent, label: 'Compacto' }] : []),
          ]}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={sourceName}>
          <div className="flex flex-col gap-3">
            <Field label={`${sourceName} de entrada`} htmlFor={`${id}-in`}>
              <textarea
                id={`${id}-in`}
                className="input min-h-96 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept={fromYaml ? '.yaml,.yml' : '.json,application/json'}
              label={`Ou solte um arquivo ${fromYaml ? '.yaml' : '.json'}`}
              onFiles={async ([file]) => setInput(await file.text())}
            />
          </div>
        </Panel>
        <Panel
          title={targetName}
          actions={
            <>
              <CopyButton value={result.output} />
              <button
                type="button"
                className="btn btn-primary !min-h-9 text-sm"
                disabled={!result.output}
                onClick={() =>
                  fromYaml
                    ? downloadText(
                        result.output,
                        'dados.json',
                        'application/json',
                      )
                    : downloadText(result.output, 'dados.yaml', 'text/yaml')
                }
              >
                Baixar
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <div aria-live="polite" className="flex flex-col gap-2">
              {result.jsonError && (
                <ErrorBox>
                  JSON inválido
                  {result.jsonError.line
                    ? ` na linha ${result.jsonError.line}, coluna ${result.jsonError.column}`
                    : ''}
                  : {result.jsonError.message}
                </ErrorBox>
              )}
              <YamlIssues
                text={input}
                issues={[...result.errors, ...result.warnings]}
              />
            </div>
            <label htmlFor={`${id}-out`} className="sr-only">
              {targetName} gerado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-96 font-mono text-sm"
              readOnly
              spellCheck={false}
              value={result.output}
            />
            {!fromYaml && (
              <p className="text-xs text-muted">
                Textos que pareceriam outro tipo (como "true" ou "010") ganham
                aspas automaticamente.
              </p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
