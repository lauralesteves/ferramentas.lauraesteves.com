/** Textos da interface. O site é só em português. */
export const strings = {
  brand: 'ferramentas',
  siteName: 'Ferramentas | Laura Esteves',
  home: {
    eyebrow: 'Utilitários gratuitos, direto no navegador',
    title: 'Ferramentas simples pra tarefas do dia a dia.',
    lead: 'Abra a ferramenta, resolva e siga a vida. Sem cadastro, sem instalar nada e sem nada entre você e a resposta.',
    privacyTitle: 'Privado por padrão.',
    privacy:
      'As ferramentas rodam no seu navegador: o que você digita ou envia não sai do seu computador e não é guardado.',
    allTools: 'Todas as ferramentas',
    count: (n: number) => (n === 1 ? '1 ferramenta' : `${n} ferramentas`),
    searchLabel: 'Buscar uma ferramenta',
    searchPlaceholder: 'Buscar: json, pdf, senha, café…',
    showing: (shown: number, total: number) =>
      `Mostrando ${shown} de ${total} ferramentas`,
    empty: 'Nenhuma ferramenta encontrada. Tente outra palavra.',
  },
  menu: {
    open: 'Abrir menu',
    close: 'Fechar menu',
    categories: 'Categorias',
    allTools: 'Todas',
  },
  tool: {
    back: 'Todas as ferramentas',
    related: 'Mais ferramentas de',
    privacy:
      'Roda no seu navegador. Nada do que você digita ou envia é guardado.',
  },
  comingSoon: {
    title: 'Em construção',
    body: 'Essa ferramenta ainda está sendo feita. Volte daqui a pouco.',
  },
  notFound: {
    title: 'Página não encontrada',
    body: 'Essa ferramenta não existe (ainda). Que tal buscar na lista?',
    cta: 'Ver todas as ferramentas',
  },
  ui: {
    copy: 'Copiar',
    copied: 'Copiado!',
    download: 'Baixar',
    clear: 'Limpar',
    dropFile: 'Arraste um arquivo aqui ou clique para escolher',
    dropFiles: 'Arraste arquivos aqui ou clique para escolher',
  },
  footer: {
    name: 'Laura Esteves',
    tagline: 'Mais um site de extrema utilidade pública',
    madeWith: 'Feito com ❤️ e ☕️ por',
    privacy:
      'Tudo roda no navegador. A única exceção é a Idade do domínio, que consulta o serviço público RDAP com o domínio digitado.',
  },
} as const;
