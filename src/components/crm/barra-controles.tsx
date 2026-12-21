import { Download, EyeOff, KanbanSquare, Plus, Rows3, Search } from "lucide-react";
import type { Closer, Faixa, Funil } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { TODAS_AS_EMPRESAS } from "@/lib/crm/pipeline";
import { SeletorPeriodo } from "@/components/layout/seletor-periodo";
import { Botao } from "@/components/ui/botao";
import { Entrada } from "@/components/ui/campo";
import { Selecao, type Opcao } from "@/components/ui/selecao";
import { cn } from "@/lib/utils";

export type Visual = "kanban" | "lista";

export function BarraControles({
  funis,
  funilId,
  aoTrocarFunil,
  empresa,
  empresas,
  visual,
  aoTrocarVisual,
  busca,
  aoBuscar,
  categoria,
  contagemCategorias,
  aoFiltrarCategoria,
  faixas,
  closers,
  closerId,
  aoFiltrarCloser,
  ocultarTestes,
  aoAlternarTestes,
  aoNovoLead,
  aoExportar,
  totalFiltrado,
}: {
  funis: Funil[];
  funilId: string;
  aoTrocarFunil: (id: string) => void;
  empresa: Empresa;
  empresas: Empresa[];
  visual: Visual;
  aoTrocarVisual: (v: Visual) => void;
  busca: string;
  aoBuscar: (v: string) => void;
  categoria: string;
  contagemCategorias?: Record<string, number>;
  aoFiltrarCategoria: (v: string) => void;
  faixas: Faixa[];
  closers: Closer[];
  closerId: string;
  aoFiltrarCloser: (v: string) => void;
  ocultarTestes: boolean;
  aoAlternarTestes: () => void;
  aoNovoLead: () => void;
  aoExportar: () => void;
  totalFiltrado: number;
}) {
  const opcoesFunil: Opcao[] = funis.map((funil) => {
    const dona = empresas.find((item) => item.id === funil.organizacao_id);
    return {
      valor: funil.id,
      rotulo: funil.nome,
      cor: dona?.cor,
      grupo: empresa.consolidadora ? (dona?.nome ?? "Sem empresa") : undefined,
    };
  });
  if (empresa.consolidadora) {
    opcoesFunil.unshift({ valor: TODAS_AS_EMPRESAS, rotulo: "Todas as empresas" });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 px-6 pt-5 pb-4">
      <SeletorPeriodo compacto />

      <Selecao
        valor={funilId}
        aoMudar={aoTrocarFunil}
        tamanho="sm"
        className="w-[190px]"
        aria-label="Funil"
        opcoes={opcoesFunil}
      />

      <div className="inline-flex h-8 items-center rounded-[6px] border border-line bg-bg-soft p-0.5">
        <BotaoVisual
          ativo={visual === "kanban"}
          aoClicar={() => aoTrocarVisual("kanban")}
          rotulo="Kanban"
        >
          <KanbanSquare className="size-3.5" />
        </BotaoVisual>
        <BotaoVisual
          ativo={visual === "lista"}
          aoClicar={() => aoTrocarVisual("lista")}
          rotulo="Lista"
        >
          <Rows3 className="size-3.5" />
        </BotaoVisual>
      </div>

      <div className="relative min-w-[210px] flex-1 sm:max-w-[280px]">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dim" />
        <Entrada
          value={busca}
          onChange={(e) => aoBuscar(e.target.value)}
          placeholder="Buscar por nome, email ou telefone"
          className="h-8 pl-8 text-[12px]"
        />
      </div>

      <Selecao
        valor={categoria}
        aoMudar={aoFiltrarCategoria}
        tamanho="sm"
        className="w-[176px]"
        aria-label="Categoria"
        opcoes={[
          { valor: "", rotulo: contagemCategorias ? `Todas as categorias · ${Object.values(contagemCategorias).reduce((s, n) => s + n, 0)}` : "Todas as categorias" },
          ...faixas.map((f) => ({
            valor: f.categoria,
            rotulo: contagemCategorias ? `Categoria ${f.categoria} · ${contagemCategorias[f.categoria] ?? 0}` : `Categoria ${f.categoria}`,
            cor: f.cor,
          })),
          { valor: "sem", rotulo: contagemCategorias ? `Sem categoria · ${contagemCategorias.sem ?? 0}` : "Sem categoria" },
        ]}
      />

      <Selecao
        valor={closerId}
        aoMudar={aoFiltrarCloser}
        tamanho="sm"
        className="w-[150px]"
        aria-label="Responsável"
        opcoes={[
          { valor: "", rotulo: "Todos os responsáveis" },
          { valor: "sem", rotulo: "Sem responsável" },
          ...closers.map((c) => ({ valor: c.nome, rotulo: c.nome, cor: c.cor })),
        ]}
      />

      <div className="ml-auto flex items-center gap-2">
        <Botao
          tamanho="sm"
          variante="fantasma"
          onClick={aoAlternarTestes}
          aria-pressed={ocultarTestes}
          title={ocultarTestes ? "Leads de teste ocultos. Clique para mostrar." : "Leads de teste visíveis. Clique para ocultar."}
          className={ocultarTestes ? "border-line bg-bg-soft text-text" : "text-dim"}
        >
          <EyeOff />
          Ocultar testes
        </Botao>
        <span className="num hidden text-[11px] text-dim sm:inline">
          {totalFiltrado} {totalFiltrado === 1 ? "lead" : "leads"}
        </span>
        <Botao tamanho="sm" onClick={aoExportar} disabled={totalFiltrado === 0}>
          <Download />
          Exportar CSV
        </Botao>
        <Botao variante="primario" tamanho="sm" onClick={aoNovoLead}>
          <Plus />
          Novo lead
        </Botao>
      </div>
    </div>
  );
}

function BotaoVisual({
  ativo,
  aoClicar,
  rotulo,
  children,
}: {
  ativo: boolean;
  aoClicar: () => void;
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      title={rotulo}
      aria-pressed={ativo}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 text-[12px] transition-colors duration-150",
        ativo ? "bg-bg-card font-semibold text-text" : "text-muted hover:text-text",
      )}
    >
      {children}
      {rotulo}
    </button>
  );
}
