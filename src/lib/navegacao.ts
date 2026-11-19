import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  FileText,
  Handshake,
  KanbanSquare,
  LayoutGrid,
  Megaphone,
  Presentation,
  Settings,
  Sparkles,
  Target,
  UserPlus,
  Wallet,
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
      {
        href: "/",
        rotulo: "Visão geral",
        descricao: "Resumo do mês e atalhos para todas as áreas",
        icone: LayoutGrid,
      },
    ],
  },
  {
    secao: "Comercial",
    itens: [
      {
        href: "/crm",
        rotulo: "Funil de leads (CRM)",
        descricao: "gerencie leads, tarefas e o funil comercial",
        icone: KanbanSquare,
      },
      {
        href: "/agenda",
        rotulo: "Agenda",
        descricao: "reuniões e calendário semanal por closer",
        icone: CalendarDays,
      },
      {
        href: "/metricas",
        rotulo: "Métricas",
        descricao: "acompanhe performance e custo de aquisição",
        icone: BarChart3,
      },
      {
        href: "/assistente",
        rotulo: "Assistente IA",
        descricao: "inteligência sobre todos os dados do sistema",
        icone: Sparkles,
        emBreve: true,
      },
      {
        href: "/metas/comercial",
        rotulo: "Metas comerciais",
        descricao: "reuniões, vendas e faturamento do time",
        icone: Target,
      },
    ],
  },
  {
    secao: "Propostas",
    itens: [
      {
        href: "/propostas/apresentacao",
        rotulo: "Apresentação comercial",
        descricao: "pitch e materiais de venda",
        icone: Presentation,
      },
      {
        href: "/propostas",
        rotulo: "Gerenciador de propostas",
        descricao: "crie, envie e acompanhe propostas",
        icone: FileText,
      },
      {
        href: "/propostas/bastao",
        rotulo: "Passagem de bastão",
        descricao: "registre o cliente fechado e envie ao operacional",
        icone: Handshake,
      },
    ],
  },
  {
    secao: "Operacional",
    itens: [
      {
        href: "/operacional",
        rotulo: "Operacional",
        descricao: "execução e acompanhamento das entregas",
        icone: ClipboardList,
      },
      {
        href: "/operacional/clientes",
        rotulo: "Novos clientes",
        descricao: "lista dos clientes recebidos via passagem de bastão",
        icone: UserPlus,
      },
      {
        href: "/metas/operacional",
        rotulo: "Metas operacionais",
        descricao: "metas de entrega, NPS e retenção",
        icone: Target,
      },
    ],
  },
  {
    secao: "Marketing",
    itens: [
      {
        href: "/marketing",
        rotulo: "Marketing",
        descricao: "campanhas, criativos e performance de mídia",
        icone: Megaphone,
        emBreve: true,
      },
      {
        href: "/metas/marketing",
        rotulo: "Metas de marketing",
        descricao: "metas de leads, CPL e investimento",
        icone: Target,
        emBreve: true,
      },
    ],
  },
  {
    secao: "Financeiro",
    itens: [
      {
        href: "/financeiro",
        rotulo: "Financeiro",
        descricao: "receitas, despesas e fluxo de caixa",
        icone: Wallet,
      },
      {
        href: "/metas/financeiro",
        rotulo: "Metas financeiras",
        descricao: "faturamento, margem e metas de caixa",
        icone: Coins,
      },
    ],
  },
  {
    itens: [
      {
        href: "/configuracoes",
        rotulo: "Configurações",
        descricao: "closers, etiquetas, funis e regras de pontuação",
        icone: Settings,
      },
    ],
  },
];

export const TODOS_ITENS: ItemNav[] = NAVEGACAO.flatMap((g) => g.itens);

/** Icone usado no cabecalho de secao da visao geral. */
export const ICONE_SECAO: Record<string, LucideIcon> = {
  Comercial: KanbanSquare,
  Propostas: FileText,
  Operacional: Building2,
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
