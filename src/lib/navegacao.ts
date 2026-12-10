import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  FileText,
  Handshake,
  KanbanSquare,
  LayoutGrid,
  ListTodo,
  BookOpen,
  Megaphone,
  Presentation,
  Settings,
  Sparkles,
  Target,
  UserPlus,
  Wallet,
  TrendingUp,
  Receipt,
  type LucideIcon,
} from "lucide-react";

export type ItemNav = {
  href: string;
  rotulo: string;
  descricao: string;
  icone: LucideIcon;
  /** marca o item como tela de em breve, sem funcionalidade nesta versao */
  emBreve?: boolean;
};

export type GrupoNav = {
  /** rotulo de secao em maiusculas, ausente no item solto */
  secao?: string;
  itens: ItemNav[];
};

export const NAVEGACAO: GrupoNav[] = [
  {
    itens: [
      { href: "/", rotulo: "Visão geral", descricao: "Resumo do mês e atalhos para todas as áreas", icone: LayoutGrid },
    ],
  },
  {
    secao: "Comercial",
    itens: [
      { href: "/crm", rotulo: "Pipeline", descricao: "leads e funil comercial em kanban", icone: KanbanSquare },
      { href: "/follow-ups", rotulo: "Follow ups", descricao: "cadência de contatos atrasados, de hoje e próximos", icone: ListTodo },
      { href: "/playbook", rotulo: "Playbook", descricao: "scripts e guias comerciais por etapa do funil", icone: BookOpen },
      { href: "/agenda", rotulo: "Atividades", descricao: "reuniões e calendário semanal por closer", icone: CalendarDays },
      { href: "/metricas", rotulo: "Indicadores", descricao: "performance e custo de aquisição", icone: BarChart3 },
      { href: "/analise-follow-up", rotulo: "Análise de follow up", descricao: "velocidade de atendimento, cadência e conversão em vendas", icone: Activity },
      { href: "/propostas", rotulo: "Propostas", descricao: "crie, envie e acompanhe propostas", icone: FileText },
      { href: "/propostas/apresentacao", rotulo: "Materiais de venda", descricao: "pitch e materiais comerciais", icone: Presentation },
      { href: "/propostas/bastao", rotulo: "Passagem de bastão", descricao: "registre o cliente fechado e envie ao operacional", icone: Handshake },
    ],
  },
  {
    secao: "Gestão",
    itens: [
      { href: "/operacional/clientes", rotulo: "Clientes", descricao: "clientes ativos e recém-convertidos", icone: UserPlus },
      { href: "/metas/comercial", rotulo: "Metas comerciais", descricao: "reuniões, vendas e faturamento do time", icone: Target },
      { href: "/metas/financeiro", rotulo: "Metas financeiras", descricao: "faturamento, margem e caixa", icone: Coins },
    ],
  },
  {
    secao: "Financeiro",
    itens: [
      { href: "/financeiro/receitas", rotulo: "Receitas", descricao: "contratos MRR e TCV, cobranças e recebimentos", icone: TrendingUp },
      { href: "/financeiro/despesas", rotulo: "Despesas", descricao: "fixas, variáveis e rateio do grupo", icone: Receipt },
      { href: "/financeiro", rotulo: "Lançamentos e resultado", descricao: "lançamentos antigos e resultado do período", icone: Wallet },
    ],
  },
  {
    secao: "Operação",
    itens: [
      { href: "/operacional", rotulo: "Projetos e tarefas", descricao: "execução e acompanhamento das entregas", icone: ClipboardList },
      { href: "/metas/operacional", rotulo: "Metas operacionais", descricao: "metas de entrega, NPS e retenção", icone: Target },
    ],
  },
  {
    itens: [
      { href: "/configuracoes", rotulo: "Configurações", descricao: "closers, etiquetas, funis e regras de pontuação", icone: Settings },
    ],
  },
];

export const TODOS_ITENS: ItemNav[] = NAVEGACAO.flatMap((g) => g.itens);

/** Icone usado no cabecalho de secao da visao geral. */
export const ICONE_SECAO: Record<string, LucideIcon> = {
  Comercial: KanbanSquare,
  Propostas: FileText,
  Gestão: Building2,
  Operação: ClipboardList,
  Marketing: Megaphone,
  Financeiro: Wallet,
};

/** Item mais especifico que casa com a rota atual. */
export function itemAtivo(pathname: string): ItemNav | undefined {
  const candidatos = TODOS_ITENS.filter(
    (i) => pathname === i.href || (i.href !== "/" && pathname.startsWith(i.href + "/")),
  );
  return candidatos.sort((a, b) => b.href.length - a.href.length)[0];
}

export function tituloDaRota(pathname: string) {
  return itemAtivo(pathname)?.rotulo ?? "Painel";
}
