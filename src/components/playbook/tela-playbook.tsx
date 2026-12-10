import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowDown, ArrowUp, Archive, ArchiveRestore, Loader2, MoreHorizontal, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import type { Empresa } from "@/lib/empresa";
import {
  CATEGORIAS_PLAYBOOK, buscarNoPlaybook, dataAtualizacao, normalizar, proximaOrdem, slugLivre, vizinhoParaTrocar,
  type DocPlaybook,
} from "@/lib/playbook";
import { carregarDocumentos, carregarNomesEtapas, criarDocumento, definirAtivo, salvarDocumento, trocarOrdem } from "@/lib/playbook-dados";
import { Markdown } from "@/components/playbook/markdown";
import { UsarNumaLigacao } from "@/components/ligacao/escolher-lead";
import { IndiceSecoes } from "@/components/playbook/indice-secoes";
import { Botao } from "@/components/ui/botao";
import { Selo } from "@/components/ui/selo";
import { AreaTexto, Campo, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";
import { Dialogo } from "@/components/ui/dialogo";
import { cn } from "@/lib/utils";

type NomeEtapa = { chave: string; nome: string; ordem: number };
const COR_PADRAO = "#F97316";

export function TelaPlaybook({ empresa, empresas, slug, q }: { empresa: Empresa; empresas: Empresa[]; slug: string; q?: string | undefined }) {
  const navigate = useNavigate();
  const [docs, setDocs] = useState<DocPlaybook[] | null>(null);
  const [etapas, setEtapas] = useState<NomeEtapa[]>([]);
  const [busca, setBusca] = useState("");
  const [arquivados, setArquivados] = useState(false);
  const [editando, setEditando] = useState(false);
  const [novoAberto, setNovoAberto] = useState(false);
  const [arquivar, setArquivar] = useState<DocPlaybook | null>(null);
  const artigo = useRef<HTMLDivElement>(null);
  const grupo = empresa.consolidadora;

  const recarregar = useCallback(async () => {
    try {
      const [lista, nomes] = await Promise.all([carregarDocumentos(), carregarNomesEtapas()]);
      setDocs(lista);
      setEtapas(nomes);
    } catch {
      toast.error("Não foi possível carregar o Playbook.");
      setDocs([]);
    }
  }, []);
  useEffect(() => void recarregar(), [recarregar]);

  const visiveis = useMemo(() => (docs ?? []).filter((d) => arquivados || d.ativo), [docs, arquivados]);
  const atual = useMemo(
    () => (docs ?? []).find((d) => d.slug === slug && d.ativo) ?? (docs ?? []).find((d) => d.slug === slug),
    [docs, slug],
  );
  const corDe = (orgId: string) => empresas.find((e) => e.id === orgId)?.cor ?? COR_PADRAO;
  const nomeEmpresa = (orgId: string) => empresas.find((e) => e.id === orgId)?.nome ?? "";
  const nomeEtapa = (chave: string) => etapas.find((e) => e.chave === chave)?.nome ?? chave;

  const grupos = useMemo(
    () =>
      CATEGORIAS_PLAYBOOK.map((c) => ({ ...c, itens: visiveis.filter((d) => d.categoria === c.chave).sort((a, b) => a.ordem - b.ordem) })).filter(
        (g) => g.itens.length > 0,
      ),
    [visiveis],
  );
  const resultados = useMemo(() => buscarNoPlaybook(visiveis, busca), [visiveis, busca]);

  const abrir = (doc: DocPlaybook, termo?: string) => {
    void navigate({ to: "/playbook/$slug", params: { slug: doc.slug }, search: termo ? { q: termo } : {} });
  };

  // ao chegar pela busca: rola até o trecho e destaca por 2 segundos
  useEffect(() => {
    if (!q || !atual || editando || !artigo.current) return;
    const alvo = normalizar(q);
    const blocos = artigo.current.querySelectorAll<HTMLElement>("p, li, td, th, h2, h3, h4");
    const achado = [...blocos].find((b) => normalizar(b.textContent ?? "").includes(alvo));
    if (!achado) return;
    achado.scrollIntoView({ behavior: "smooth", block: "center" });
    achado.classList.add("trecho-destacado");
    const t = setTimeout(() => achado.classList.remove("trecho-destacado"), 2000);
    return () => { clearTimeout(t); achado.classList.remove("trecho-destacado"); };
  }, [q, atual, editando]);

  async function mover(doc: DocPlaybook, direcao: -1 | 1) {
    const vizinho = vizinhoParaTrocar(docs ?? [], doc, direcao);
    if (!vizinho) return;
    try { await trocarOrdem(doc, vizinho); await recarregar(); } catch { toast.error("Não foi possível mudar a ordem."); }
  }

  async function confirmarArquivar() {
    if (!arquivar) return;
    try {
      await definirAtivo(arquivar.id, false);
      toast.success("Documento arquivado.");
      setArquivar(null);
      await recarregar();
    } catch { toast.error("Não foi possível arquivar."); }
  }

  if (docs === null) return <div className="flex items-center gap-2 px-6 py-8 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />Carregando o Playbook</div>;

  const indice = (
    <div className="space-y-4">
      {grupos.map((g) => (
        <div key={g.chave}>
          <p className="label-secao mb-1.5 px-2">{g.rotulo}</p>
          <ul className="space-y-0.5">
            {g.itens.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => abrir(d)}
                  aria-current={atual?.id === d.id ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors",
                    atual?.id === d.id ? "bg-bg-soft font-semibold text-text" : "text-muted hover:bg-bg-soft hover:text-text",
                    !d.ativo && "opacity-55",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{d.titulo}</span>
                  {grupo ? <Selo cor={corDe(d.organizacao_id)} className="shrink-0 px-1.5 py-0 text-[10px]">{nomeEmpresa(d.organizacao_id)}</Selo> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!grupos.length ? <p className="px-2 text-[12px] text-dim">Nenhum documento.</p> : null}
    </div>
  );

  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_210px]">
      {/* esquerda */}
      <aside className="hidden lg:block">
        <div className="sticky top-5 max-h-[calc(100dvh-7rem)] space-y-3 overflow-y-auto rolagem-fina pr-1">
          <BuscaCampo valor={busca} aoMudar={setBusca} />
          {busca.trim().length >= 2 ? (
            <ResultadosBusca resultados={resultados} aoAbrir={(d) => { abrir(d, busca.trim()); }} />
          ) : indice}
          <div className="space-y-2 border-t border-line-soft pt-3">
            <label className="flex cursor-pointer items-center gap-2 px-2 text-[12px] text-muted">
              <input type="checkbox" checked={arquivados} onChange={(e) => setArquivados(e.target.checked)} />Mostrar arquivados
            </label>
            <Botao tamanho="sm" className="w-full" onClick={() => setNovoAberto(true)}><Plus />Novo documento</Botao>
          </div>
        </div>
      </aside>

      {/* celular: seletor e busca */}
      <div className="space-y-2 lg:hidden">
        <Selecao
          valor={atual?.slug ?? ""}
          aoMudar={(s) => { const d = visiveis.find((x) => x.slug === s); if (d) abrir(d); }}
          aria-label="Documento do Playbook"
          placeholder="Escolha um documento"
          opcoes={grupos.flatMap((g) => g.itens.map((d) => ({ valor: d.slug, rotulo: `${g.rotulo} · ${d.titulo}` })))}
        />
        <BuscaCampo valor={busca} aoMudar={setBusca} />
        {busca.trim().length >= 2 ? <ResultadosBusca resultados={resultados} aoAbrir={(d) => { abrir(d, busca.trim()); setBusca(""); }} /> : null}
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-[12px] text-muted"><input type="checkbox" checked={arquivados} onChange={(e) => setArquivados(e.target.checked)} />Mostrar arquivados</label>
          <Botao tamanho="sm" onClick={() => setNovoAberto(true)}><Plus />Novo documento</Botao>
        </div>
      </div>

      {/* centro */}
      <main className="min-w-0">
        {!atual ? (
          <div className="rounded-lg border border-line bg-bg-card p-8 text-center text-[13px] text-muted">
            Documento não encontrado para a empresa selecionada.
            {visiveis[0] ? <div className="mt-3"><Botao tamanho="sm" onClick={() => visiveis[0] && abrir(visiveis[0])}>Abrir o primeiro documento</Botao></div> : null}
          </div>
        ) : editando ? (
          <Editor key={atual.id} doc={atual} cor={corDe(atual.organizacao_id)} aoCancelar={() => setEditando(false)} aoSalvar={async () => { setEditando(false); await recarregar(); }} />
        ) : (
          <article className="rounded-lg border border-line bg-bg-card px-5 py-5 shadow-sm sm:px-8 sm:py-7">
            <header className="mb-5 border-b border-line-soft pb-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="label-secao">{CATEGORIAS_PLAYBOOK.find((c) => c.chave === atual.categoria)?.rotulo ?? atual.categoria}</span>
                    {grupo ? <Selo cor={corDe(atual.organizacao_id)}>{nomeEmpresa(atual.organizacao_id)}</Selo> : null}
                    {!atual.ativo ? <Selo cor="#94a3b8">Arquivado</Selo> : null}
                  </div>
                  <h1 className="font-display text-[24px] leading-tight font-extrabold">{atual.titulo}</h1>
                  {atual.descricao ? <p className="mt-1.5 text-[13px] text-muted">{atual.descricao}</p> : null}
                </div>
                <div className="flex items-center gap-1.5">
                  {atual.modo_ligacao && atual.ativo ? <UsarNumaLigacao roteiro={atual.slug} /> : null}
                  <Botao tamanho="sm" onClick={() => setEditando(true)}><Pencil />Editar</Botao>
                  <MenuDocumento
                    doc={atual}
                    podeSubir={Boolean(vizinhoParaTrocar(docs, atual, -1))}
                    podeDescer={Boolean(vizinhoParaTrocar(docs, atual, 1))}
                    aoMover={(d) => void mover(atual, d)}
                    aoArquivar={() => setArquivar(atual)}
                    aoRestaurar={async () => { await definirAtivo(atual.id, true); await recarregar(); }}
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {atual.etapas_chaves.map((c) => <Selo key={c} cor="#5B8CFF">{nomeEtapa(c)}</Selo>)}
                <span className="text-[11px] text-dim">Atualizado em {dataAtualizacao(atual.atualizado_em)}</span>
              </div>
            </header>
            <div ref={artigo}><Markdown md={atual.conteudo_md} cor={corDe(atual.organizacao_id)} /></div>
          </article>
        )}
      </main>

      {/* direita */}
      <aside className="hidden xl:block">
        {atual && !editando ? (
          <div className="sticky top-5">
            <p className="label-secao mb-2">Nesta página</p>
            <IndiceSecoes key={atual.id} md={atual.conteudo_md} />
          </div>
        ) : null}
      </aside>

      <NovoDocumento
        aberto={novoAberto}
        aoFechar={() => setNovoAberto(false)}
        empresa={empresa}
        empresas={empresas}
        etapas={etapas}
        docs={docs}
        aoCriar={async (slugNovo) => { setNovoAberto(false); await recarregar(); await navigate({ to: "/playbook/$slug", params: { slug: slugNovo }, search: {} }); setEditando(true); }}
      />
      <Dialogo
        aberto={Boolean(arquivar)}
        aoFechar={() => setArquivar(null)}
        titulo="Arquivar documento?"
        descricao={arquivar ? `"${arquivar.titulo}" sai do índice e do painel dos leads. Você pode vê-lo em "Mostrar arquivados".` : undefined}
        rodape={<><Botao variante="fantasma" onClick={() => setArquivar(null)}>Cancelar</Botao><Botao variante="perigo" onClick={() => void confirmarArquivar()}>Arquivar</Botao></>}
      >
        <p className="text-[12px] text-muted">O conteúdo é mantido no banco.</p>
      </Dialogo>
    </div>
  );
}

function BuscaCampo({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dim" />
      <Entrada aria-label="Buscar no Playbook" placeholder="Buscar no Playbook" value={valor} onChange={(e) => aoMudar(e.target.value)} className="pl-8" />
    </div>
  );
}

function ResultadosBusca({ resultados, aoAbrir }: { resultados: ReturnType<typeof buscarNoPlaybook>; aoAbrir: (d: DocPlaybook) => void }) {
  if (!resultados.length) return <p className="px-2 text-[12px] text-dim">Nada encontrado.</p>;
  return (
    <ul className="space-y-1.5" aria-label="Resultados da busca">
      {resultados.map((r) => (
        <li key={r.doc.id}>
          <button type="button" onClick={() => aoAbrir(r.doc)} className="w-full rounded-md border border-line-soft bg-bg-soft px-2.5 py-2 text-left hover:border-line-forte">
            <p className="text-[12.5px] font-semibold text-text">{r.doc.titulo}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{r.antes}<mark className="rounded-[3px] bg-warn/25 px-0.5 text-warn">{r.termo}</mark>{r.depois}</p>
          </button>
        </li>
      ))}
    </ul>
  );
}

function MenuDocumento({ doc, podeSubir, podeDescer, aoMover, aoArquivar, aoRestaurar }: {
  doc: DocPlaybook; podeSubir: boolean; podeDescer: boolean; aoMover: (d: -1 | 1) => void; aoArquivar: () => void; aoRestaurar: () => void;
}) {
  const item = "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-muted outline-none focus:bg-bg-soft focus:text-text data-[disabled]:cursor-default data-[disabled]:opacity-40";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild><Botao tamanho="icone" aria-label="Mais ações do documento"><MoreHorizontal /></Botao></DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-[90] min-w-[190px] rounded-lg border border-line bg-bg-card p-1 shadow-2xl">
          <DropdownMenu.Item disabled={!podeSubir} onSelect={() => aoMover(-1)} className={item}><ArrowUp className="size-3.5" />Mover para cima</DropdownMenu.Item>
          <DropdownMenu.Item disabled={!podeDescer} onSelect={() => aoMover(1)} className={item}><ArrowDown className="size-3.5" />Mover para baixo</DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {doc.ativo
            ? <DropdownMenu.Item onSelect={aoArquivar} className={cn(item, "text-red")}><Archive className="size-3.5" />Arquivar</DropdownMenu.Item>
            : <DropdownMenu.Item onSelect={aoRestaurar} className={item}><ArchiveRestore className="size-3.5" />Restaurar</DropdownMenu.Item>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Editor({ doc, cor, aoCancelar, aoSalvar }: { doc: DocPlaybook; cor: string; aoCancelar: () => void; aoSalvar: () => Promise<void> }) {
  const [titulo, setTitulo] = useState(doc.titulo);
  const [descricao, setDescricao] = useState(doc.descricao ?? "");
  const [md, setMd] = useState(doc.conteudo_md);
  const [salvando, setSalvando] = useState(false);
  const sujo = titulo !== doc.titulo || descricao !== (doc.descricao ?? "") || md !== doc.conteudo_md;
  const liberado = useRef(false);

  useBlocker({
    shouldBlockFn: () => sujo && !liberado.current && !window.confirm("Há alterações não salvas. Sair mesmo assim?"),
    enableBeforeUnload: () => sujo && !liberado.current,
  });

  async function salvar() {
    if (!titulo.trim()) { toast.error("Informe o título."); return; }
    setSalvando(true);
    try {
      await salvarDocumento(doc.id, { titulo: titulo.trim(), descricao: descricao.trim() || null, conteudo_md: md });
      liberado.current = true;
      toast.success("Documento salvo.");
      await aoSalvar();
    } catch {
      toast.error("Não foi possível salvar. Verifique sua permissão nesta empresa.");
    } finally { setSalvando(false); }
  }

  function cancelar() {
    if (sujo && !window.confirm("Descartar as alterações não salvas?")) return;
    aoCancelar();
  }

  return (
    <section className="space-y-3 rounded-lg border border-line bg-bg-card p-4 sm:p-5" aria-label="Editor do documento">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Título"><Entrada aria-label="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} /></Campo>
        <Campo rotulo="Descrição"><Entrada aria-label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} /></Campo>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <AreaTexto aria-label="Conteúdo em markdown" value={md} onChange={(e) => setMd(e.target.value)} className="min-h-[60vh] font-mono text-[12.5px] leading-relaxed" />
        <div className="rolagem-fina max-h-[70vh] min-h-[60vh] overflow-y-auto rounded-[6px] border border-line-soft bg-bg px-4 py-3" aria-label="Pré-visualização">
          <Markdown md={md} cor={cor} />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        {sujo ? <span className="mr-auto text-[11px] text-warn">Alterações não salvas</span> : null}
        <Botao variante="fantasma" onClick={cancelar}>Cancelar</Botao>
        <Botao variante="primario" disabled={salvando || !sujo} onClick={() => void salvar()}>{salvando ? <Loader2 className="animate-spin" /> : null}Salvar</Botao>
      </div>
    </section>
  );
}

function NovoDocumento({ aberto, aoFechar, empresa, empresas, etapas, docs, aoCriar }: {
  aberto: boolean; aoFechar: () => void; empresa: Empresa; empresas: Empresa[]; etapas: NomeEtapa[]; docs: DocPlaybook[]; aoCriar: (slug: string) => Promise<void>;
}) {
  const reais = empresas.filter((e) => !e.consolidadora);
  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState("guia");
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [orgId, setOrgId] = useState(empresa.consolidadora ? "" : empresa.id);
  const [salvando, setSalvando] = useState(false);

  async function criar() {
    if (!titulo.trim() || !orgId) { toast.error(orgId ? "Informe o título." : "Escolha a empresa."); return; }
    setSalvando(true);
    try {
      const slug = slugLivre(docs, titulo, orgId);
      await criarDocumento({ organizacao_id: orgId, slug, titulo: titulo.trim(), categoria, ordem: proximaOrdem(docs, categoria, orgId), etapas_chaves: escolhidas });
      setTitulo(""); setEscolhidas([]);
      await aoCriar(slug);
    } catch {
      toast.error("Não foi possível criar o documento.");
    } finally { setSalvando(false); }
  }

  return (
    <Dialogo
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Novo documento"
      largura={480}
      rodape={<><Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" disabled={salvando} onClick={() => void criar()}>Criar</Botao></>}
    >
      <div className="space-y-3">
        <Campo rotulo="Título"><Entrada aria-label="Título do novo documento" value={titulo} onChange={(e) => setTitulo(e.target.value)} /></Campo>
        {empresa.consolidadora ? (
          <Campo rotulo="Empresa"><Selecao valor={orgId} aoMudar={setOrgId} aria-label="Empresa" placeholder="Escolha a empresa" opcoes={reais.map((e) => ({ valor: e.id, rotulo: e.nome }))} /></Campo>
        ) : null}
        <Campo rotulo="Categoria"><Selecao valor={categoria} aoMudar={setCategoria} aria-label="Categoria" opcoes={CATEGORIAS_PLAYBOOK.map((c) => ({ valor: c.chave, rotulo: c.rotulo }))} /></Campo>
        <Campo rotulo="Etapas do funil">
          <div className="flex flex-wrap gap-1.5">
            {etapas.map((e) => {
              const marcado = escolhidas.includes(e.chave);
              return (
                <button key={e.chave} type="button" aria-pressed={marcado}
                  onClick={() => setEscolhidas((l) => (marcado ? l.filter((x) => x !== e.chave) : [...l, e.chave]))}
                  className={cn("rounded-md border px-2.5 py-1 text-[12px]", marcado ? "border-red bg-red/10 text-text" : "border-line text-muted hover:text-text")}>
                  {e.nome}
                </button>
              );
            })}
          </div>
        </Campo>
      </div>
    </Dialogo>
  );
}
