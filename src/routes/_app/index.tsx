import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/lib/navegar";
import { ArrowUpRight } from "lucide-react";
import { NAVEGACAO } from "@/lib/navegacao";
import { Marca } from "@/components/layout/marca";
import { Pagina } from "@/components/layout/pagina";
import { Metricas } from "@/components/operacao/metricas";

export const Route = createFileRoute("/_app/")({
  head: () => ({
    meta: [
      { title: "Grupo GG, visão geral" },
      { name: "description", content: "Central de gestão da Lustro e da VoaTech." },
      { property: "og:title", content: "Grupo GG, visão geral" },
      { property: "og:description", content: "Central de gestão da Lustro e da VoaTech." },
    ],
  }),
  component: VisaoGeral,
});

function VisaoGeral() {
  const secoes = NAVEGACAO.filter((g) => g.secao);

  return (
    <Pagina>
      <header className="mb-10">
        <Marca tamanho={30} />
        <p className="label-secao mt-2">Painel</p>
        <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-muted">
          A central de gestão da Lustro e da VoaTech. Comercial, propostas, operação,
          marketing e financeiro no mesmo lugar.
        </p>
      </header>

      <Metricas compacto />

      {secoes.map((grupo) => (
        <section key={grupo.secao} className="mb-9">
          <div className="mb-4 flex items-center gap-4">
            <p className="label-secao shrink-0">{grupo.secao}</p>
            <div className="h-px flex-1 bg-line" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {grupo.itens.map((item) => {
              const Icone = item.icone;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group relative rounded-[8px] border border-line bg-bg-soft p-4 transition-colors duration-150 hover:border-line-forte hover:bg-bg-card"
                >
                  <ArrowUpRight className="absolute top-3.5 right-3.5 size-4 text-dim transition-colors duration-150 group-hover:text-red" />

                  <span className="inline-flex size-9 items-center justify-center rounded-[7px] bg-[color-mix(in_oklab,var(--red)_calc(0.1*100%),transparent)]">
                    <Icone className="size-[18px] text-red" />
                  </span>

                  <p className="mt-3 pr-6 text-[14px] font-bold">
                    {item.rotulo}
                    {item.emBreve ? (
                      <span className="ml-2 align-middle text-[10px] font-bold tracking-[0.18em] text-dim uppercase">
                        Em breve
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {item.descricao}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

    </Pagina>
  );
}
