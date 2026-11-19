/**
 * Empresa escolhida no seletor global (Grupo GG, Lustro, VoaTech).
 * A escolha vai em todo pedido ao banco pelo header x-gg-org; o próprio banco
 * filtra as leituras e define a empresa dos registros novos.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Empresa = { id: string; slug: string; nome: string; cor: string; consolidadora: boolean };

const CHAVE = "gg_empresa";
let atual: string | null = null;
const ouvintes = new Set<() => void>();

function aplicarHeader(id: string | null) {
  // o PostgrestClient copia estes headers em cada consulta nova
  const rest = (supabase as unknown as { rest: { headers: Headers } }).rest;
  if (id) rest.headers.set("x-gg-org", id);
  else rest.headers.delete("x-gg-org");
}

if (typeof window !== "undefined") {
  try {
    atual = localStorage.getItem(CHAVE);
  } catch {
    atual = null;
  }
  aplicarHeader(atual);
}

export function definirEmpresa(id: string) {
  atual = id;
  try {
    localStorage.setItem(CHAVE, id);
  } catch {
    // sem storage, vale só nesta aba
  }
  aplicarHeader(id);
  ouvintes.forEach((f) => f());
}

export function useEmpresaId() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => atual,
    () => null,
  );
}

export async function carregarEmpresas(): Promise<Empresa[]> {
  const { data, error } = await supabase
    .from("gg_organizacoes")
    .select("id,slug,nome,cor,consolidadora")
    .eq("ativo", true)
    .order("consolidadora", { ascending: false })
    .order("nome");
  if (error) throw error;
  const lista = (data ?? []) as Empresa[];
  // garante uma escolha válida para este usuário
  if (lista.length && !lista.some((e) => e.id === atual)) definirEmpresa(lista[0].id);
  return lista;
}

/** Chama o efeito toda vez que a empresa muda (depois da primeira). */
export function useAoTrocarEmpresa(efeito: () => void) {
  const id = useEmpresaId();
  useEffect(() => {
    if (id) efeito();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}

/** Lista de empresas + a escolhida no seletor, para telas que precisam saber se é a visão consolidada. */
export function useEmpresas() {
  const id = useEmpresaId();
  const [lista, setLista] = useState<Empresa[]>([]);
  useEffect(() => {
    let vivo = true;
    carregarEmpresas().then((l) => vivo && setLista(l)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);
  const atualEmpresa = lista.find((e) => e.id === id) ?? null;
  return { lista, atual: atualEmpresa, operacionais: lista.filter((e) => !e.consolidadora), grupo: lista.find((e) => e.consolidadora) ?? null };
}
