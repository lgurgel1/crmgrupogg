
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Database, Tables } from "@/types/database";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/vazio";
import { Selecao } from "@/components/ui/selecao";
import { toast } from "sonner";

export type NomeTabela = keyof Database["public"]["Tables"];
// Paginação explícita: o limite padrão do PostgREST não pode truncar indicadores.
export async function lerTudo<T extends NomeTabela>(
  tabela: T,
  ordenarPor: string[] = ["id"],
): Promise<Tables<T>[]> {
  const db = supabaseBrowser();
  const linhas: Tables<T>[] = [];
  for (let de = 0; ; de += 1000) {
    let consulta = db.from(tabela).select("*").range(de, de + 999);
    for (const coluna of ordenarPor) consulta = consulta.order(coluna);
    const { data, error } = await consulta;
    if (error) throw error;
    const lote = data as unknown as Tables<T>[];
    linhas.push(...lote);
    if (lote.length < 1000) return linhas;
  }
}
export function useTabela<T extends NomeTabela>(tabela: T, ordenarPor?: string[]) {
  const [dados, setDados] = useState<Tables<T>[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  useEffect(() => {
    let ativo = true;
    lerTudo(tabela, ordenarPor)
      .then((rows) => {
        if (ativo) {
          setDados(rows);
          setErro("");
          setCarregando(false);
        }
      })
      .catch((e) => {
        if (ativo) {
          setErro(e.message || "Falha ao carregar os dados.");
          setCarregando(false);
        }
      });
    const db = supabaseBrowser();
    const canal = db
      .channel(`tabela-${tabela}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: tabela },
        recarregar,
      )
      .subscribe();
    return () => {
      ativo = false;
      void db.removeChannel(canal);
    };
  }, [tabela, versao, recarregar, ordenarPor]);
  return { dados, erro, carregando, recarregar };
}
export function erroMensagem(e: unknown) {
  return e && typeof e === "object" && "message" in e
    ? String(e.message)
    : "Não foi possível salvar. Tente novamente.";
}
export function useSalvar(aoSalvar: () => void) {
  const [salvando, setSalvando] = useState(false);
  async function salvar(acao: () => PromiseLike<{ error: unknown }>) {
    if (salvando) return false;
    setSalvando(true);
    try {
      const { error } = await acao();
      if (error) throw error;
      aoSalvar();
      toast.success("Salvo com sucesso.");
      return true;
    } catch (e) {
      toast.error(erroMensagem(e));
      return false;
    } finally {
      setSalvando(false);
    }
  }
  return { salvando, salvar };
}
export function Estado({
  fontes,
  children,
}: {
  fontes: { erro: string; carregando: boolean; recarregar: () => void }[];
  children: ReactNode;
}) {
  const erro = fontes.find((f) => f.erro)?.erro;
  if (erro)
    return (
      <Vazio
        titulo="Não foi possível carregar os dados"
        frase={erro}
        acao={
          <Botao onClick={() => fontes.forEach((f) => f.recarregar())}>
            Tentar novamente
          </Botao>
        }
      />
    );
  if (fontes.some((f) => f.carregando))
    return (
      <p className="py-16 text-center text-sm text-muted" role="status">
        Carregando dados da operação...
      </p>
    );
  return children;
}
export function Cabecalho({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="label-secao mb-2">Grupo GG / Gestão</p>
        <h1 className="font-display text-[26px] font-bold">{titulo}</h1>
        <p className="mt-2 max-w-2xl text-[12px] text-muted">{descricao}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  );
}
export function Cards({
  itens,
}: {
  itens: { titulo: string; valor: ReactNode; detalhe?: string }[];
}) {
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {itens.map((i) => (
        <div
          key={i.titulo}
          className="min-h-[120px] rounded-lg border border-line bg-bg-card p-5 transition-colors hover:border-line-forte"
        >
          <p className="label-secao">{i.titulo}</p>
          <p className="num mt-3 font-display text-[27px] font-bold">{i.valor}</p>
          {i.detalhe && <p className="mt-2 text-xs text-muted">{i.detalhe}</p>}
        </div>
      ))}
    </div>
  );
}
export function Tabela({
  colunas,
  children,
  vazio = false,
}: {
  colunas: string[];
  children: ReactNode;
  vazio?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-bg-soft text-xs text-muted">
          <tr>
            {colunas.map((c) => (
              <th key={c} className="whitespace-nowrap px-4 py-3 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft [&_td]:px-4 [&_td]:py-3">
          {vazio ? (
            <tr>
              <td colSpan={colunas.length} className="text-center text-muted">
                Nenhum registro encontrado. Ajuste os filtros ou crie o primeiro
                registro.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}
export function Escolha({
  valor,
  aoMudar,
  opcoes,
  todos,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  opcoes: { id: string; nome: string }[];
  todos?: string;
}) {
  return (
    <Selecao
      valor={valor}
      aoMudar={aoMudar}
      aria-label={todos ?? "Selecione uma opção"}
      opcoes={[
        ...(todos ? [{ valor: "", rotulo: todos }] : []),
        ...opcoes.map((o) => ({ valor: o.id, rotulo: o.nome })),
      ]}
    />
  );
}
