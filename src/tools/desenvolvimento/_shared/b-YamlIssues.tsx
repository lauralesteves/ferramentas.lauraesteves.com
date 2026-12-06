import { excerpt, type YamlIssue } from './b-yaml';

/** Lista de erros e avisos de YAML com o trecho da linha marcada. */
export function YamlIssues({
  text,
  issues,
}: {
  text: string;
  issues: YamlIssue[];
}) {
  if (!issues.length) return null;
  return (
    <ul className="flex flex-col gap-2">
      {issues.slice(0, 20).map((issue) => {
        const danger = issue.severity === 'erro';
        return (
          <li
            key={`${issue.severity}-${issue.line}-${issue.column}-${issue.code}`}
            className={`rounded-xl border px-3 py-2 text-sm ${
              danger
                ? 'border-danger/50 bg-danger/10'
                : 'border-amber/50 bg-amber/10'
            }`}
          >
            <p
              className={`font-semibold ${danger ? 'text-danger' : 'text-amber'}`}
            >
              {danger ? 'Erro' : 'Aviso'}
              {issue.line
                ? ` na linha ${issue.line}, coluna ${issue.column}`
                : ''}
              : {issue.message}
            </p>
            {issue.line > 0 && (
              <pre className="mt-2 overflow-x-auto font-mono text-xs text-text">
                {excerpt(text, issue.line, issue.column)}
              </pre>
            )}
            <p className="mt-1 text-xs text-muted">{issue.detail}</p>
          </li>
        );
      })}
    </ul>
  );
}
