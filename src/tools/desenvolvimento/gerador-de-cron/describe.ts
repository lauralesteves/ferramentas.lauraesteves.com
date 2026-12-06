import cronstrue from 'cronstrue';
import 'cronstrue/locales/pt_BR';

/** Descrição em português da expressão (via cronstrue). */
export function describeCron(expr: string): string {
  return cronstrue.toString(expr, {
    locale: 'pt_BR',
    use24HourTimeFormat: true,
    verbose: false,
  });
}
