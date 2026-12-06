import { format, type SqlLanguage } from 'sql-formatter';

export type KeywordCase = 'preserve' | 'upper' | 'lower';
export type Indent = '2' | '4' | 'tab';

export const DIALECTS: { value: SqlLanguage; label: string }[] = [
  { value: 'sql', label: 'SQL padrão' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'tsql', label: 'SQL Server (T-SQL)' },
  { value: 'plsql', label: 'Oracle (PL/SQL)' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
  { value: 'redshift', label: 'Redshift' },
];

export interface SqlOptions {
  dialect: SqlLanguage;
  keywordCase: KeywordCase;
  indent: Indent;
}

export function formatSql(sql: string, options: SqlOptions): string {
  return format(sql, {
    language: options.dialect,
    keywordCase: options.keywordCase,
    tabWidth: options.indent === '4' ? 4 : 2,
    useTabs: options.indent === 'tab',
    linesBetweenQueries: 1,
  });
}

/** Junta tudo numa linha só, sem comentários. Strings ficam intactas. */
export function minifySql(sql: string): string {
  const parts: { code: boolean; text: string }[] = [];
  let code = '';
  const flush = () => {
    if (code) parts.push({ code: true, text: code });
    code = '';
  };
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === "'" || c === '"' || c === '`') {
      let end = i + 1;
      // Aspas dobradas ('') são escape dentro da string.
      while (end < sql.length) {
        if (sql[end] === c && sql[end + 1] === c) end += 2;
        else if (sql[end] === c) break;
        else end += 1;
      }
      flush();
      parts.push({ code: false, text: sql.slice(i, end + 1) });
      i = end + 1;
    } else if (c === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      i = end < 0 ? sql.length : end;
      code += ' ';
    } else if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end < 0 ? sql.length : end + 2;
      code += ' ';
    } else {
      code += c;
      i += 1;
    }
  }
  flush();
  return parts
    .map((p) =>
      p.code
        ? p.text
            .replace(/\s+/g, ' ')
            .replace(/ ?([(),;]) ?/g, (_, ch: string) =>
              ch === ',' ? ', ' : ch === ';' ? '; ' : ch,
            )
        : p.text,
    )
    .join('')
    .trim();
}

/** Traduz o erro do sql-formatter, preservando linha e coluna. */
export function describeSqlError(message: string): string {
  const pos = /line (\d+) column (\d+)/i.exec(message);
  const token = /Unexpected "([^"]*)"/i.exec(message);
  if (pos)
    return `Não consegui entender o SQL perto da linha ${pos[1]}, coluna ${pos[2]}${token ? ` (trecho "${token[1].trim()}")` : ''}. Confira o dialeto escolhido.`;
  return message;
}
