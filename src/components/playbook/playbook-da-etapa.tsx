import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, ChevronDown, ExternalLink, Sparkles, X } from "lucide-react";
import { carregarDocumentosDaEtapa } from "@/lib/playbook-dados";
import type { DocPlaybook, LeadParaScript } from "@/lib/playbook";
import { Markdown } from "@/components/playbook/markdown";
import { IndiceSecoes } from "@/components/playbook/indice-secoes";
import { cn } from "@/lib/utils";
import { useEmpresas } from "@/lib/empresa";

/** Seção recolhível com os documentos do Playbook úteis na etapa atual do lead. */
export function PlaybookDaEtapa({ organizacaoId, etapaChave, cor, lead }: {
  organizacaoId: string | null | undefined; etapaChave: string | null | undefined; cor?: string | undefined; lead: LeadParaScript;
}) {
  const { lista } = useEmpresas();
  const corEmpresa = cor ?? lista.find((e) => e.id === organizacaoId)?.cor ?? "#F97316";
  const [aberta, setAberta] = useState(true);
  const [docs, setDocs] = useState<DocPlaybook[] | null>(null);
  const [doc, setDoc] = useState<DocPlaybook | null>(null);
  const [raiz, setRaiz] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!organizacaoId || !etapaChave) { setDocs([]); return; }
    let vivo = true;
    carregarDocumentosDaEtapa(organizacaoId, etapaChave).then((l) => vivo && setDocs(l)).catch(() => vivo && setDocs([]));
    return () => { vivo = false; };
  }, [organizacaoId, etapaChave]);

  return (
    <section className="rounded-lg border border-line bg-bg-soft" aria-label="Playbook desta etapa">
      <button type="button" onClick={() => setAberta((v) => !v)} aria-expanded={aberta} className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold"><BookOpen className="size-4 text-red" />Playbook desta etapa</span>
        <ChevronDown className={cn("size-4 text-dim transition-transform", aberta && "rotate-180")} />
      </button>
      {aberta ? (
        <div className="border-t border-line-soft px-2 py-2">
          {docs === null ? <p className="px-1.5 py-1 text-[12px] text-dim">Carregando…</p>
            : docs.length === 0 ? <p className="px-1.5 py-1 text-[12px] text-dim">Nenhum documento para esta etapa.</p>
            : (
              <ul className="space-y-0.5">
                {docs.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => setDoc(d)} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-bg-card">
                      <span className="block text-[12.5px] font-medium text-text">{d.titulo}</span>
                      {d.descricao ? <span className="block truncate text-[11px] text-muted">{d.descricao}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      ) : null}

      <Dialog.Root open={Boolean(doc)} onOpenChange={(v) => !v && setDoc(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="anim-fade fixed inset-0 z-[95] bg-black/55" />
          <Dialog.Content className="anim-fade fixed inset-y-0 right-0 z-[96] flex w-full flex-col border-l border-line bg-bg-card shadow-2xl sm:w-[620px]">
            {doc ? (
              <>
                <div className="space-y-2.5 border-b border-line px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="label-secao mb-1">Playbook</p>
                      <Dialog.Title className="font-display text-[18px] font-bold">{doc.titulo}</Dialog.Title>
                      <Dialog.Description className="mt-0.5 text-[12px] text-muted">{doc.descricao ?? "Documento do Playbook"}</Dialog.Description>
                    </div>
                    <Dialog.Close aria-label="Fechar documento" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-dim hover:bg-bg-soft hover:text-text"><X className="size-4" /></Dialog.Close>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-[11px] text-ok"><Sparkles className="size-3.5" />Nome do lead preenchido automaticamente</p>
                    <Link to="/playbook/$slug" params={{ slug: doc.slug }} search={{}} className="inline-flex items-center gap-1 text-[12px] text-red underline">Abrir no Playbook<ExternalLink className="size-3" /></Link>
                  </div>
                  <IndiceSecoes md={doc.conteudo_md} raiz={raiz} compacto />
                </div>
                <div ref={setRaiz} className="rolagem-fina flex-1 overflow-y-auto px-5 py-5">
                  <Markdown md={doc.conteudo_md} cor={corEmpresa} lead={lead} />
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
