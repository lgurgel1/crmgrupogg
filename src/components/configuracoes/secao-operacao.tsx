
import { useState } from "react";
import { useRouter } from "@/lib/navegar";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";
import {
  Estado,
  Escolha,
  Tabela,
  useSalvar,
  useTabela,
} from "@/components/operacao/base";
export function SecaoOperacao() {
  const closers = useTabela("closers_lustro"),
    etiquetas = useTabela("etiquetas_lustro"),
    funis = useTabela("funis_lustro"),
    etapas = useTabela("etapas_lustro");
  const [nome, setNome] = useState(""),
    [email, setEmail] = useState(""),
    [cor, setCor] = useState("#E31E24"),
    [etiqueta, setEtiqueta] = useState(""),
    [funil, setFunil] = useState(""),
    [funilNome, setFunilNome] = useState("");
  const router = useRouter();
  const { salvar, salvando } = useSalvar(() => {
    closers.recarregar();
    etiquetas.recarregar();
    funis.recarregar();
    etapas.recarregar();
    router.refresh();
  });
  return (
    <Estado fontes={[closers, etiquetas, funis, etapas]}>
      <section className="space-y-5">
        <h2 className="label-secao">Closers</h2>
        <form
          className="grid items-end gap-3 sm:grid-cols-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser()
                  .from("closers_lustro")
                  .insert({
                    nome: nome.trim(),
                    email: email.trim() || null,
                    cor,
                  }),
              )
            ) {
              setNome("");
              setEmail("");
            }
          }}
        >
          <Campo rotulo="NOME">
            <Entrada
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </Campo>
          <Campo rotulo="EMAIL">
            <Entrada
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Campo>
          <Campo rotulo="COR DA AGENDA">
            <Entrada
              type="color"
              value={cor}
              onChange={(e) => setCor(e.target.value)}
            />
          </Campo>
          <Botao type="submit" variante="primario" disabled={salvando}>
            Adicionar closer
          </Botao>
        </form>
        <Tabela
          colunas={["Nome", "Email", "Situação", "Ação"]}
          vazio={!closers.dados.length}
        >
          {closers.dados.map((c) => (
            <tr key={c.id}>
              <td>{c.nome}</td>
              <td>{c.email}</td>
              <td>{c.ativo ? "Ativo" : "Inativo"}</td>
              <td>
                <Botao
                  tamanho="sm"
                  disabled={salvando}
                  onClick={() =>
                    salvar(() =>
                      supabaseBrowser()
                        .from("closers_lustro")
                        .update({ ativo: !c.ativo })
                        .eq("id", c.id),
                    )
                  }
                >
                  {c.ativo ? "Desativar" : "Ativar"}
                </Botao>
              </td>
            </tr>
          ))}
        </Tabela>
      </section>
      <section className="mt-10 space-y-5">
        <h2 className="label-secao">Etiquetas</h2>
        <form
          className="flex gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser()
                  .from("etiquetas_lustro")
                  .insert({ nome: etiqueta.trim() }),
              )
            )
              setEtiqueta("");
          }}
        >
          <Entrada
            aria-label="Nome da etiqueta"
            required
            value={etiqueta}
            onChange={(e) => setEtiqueta(e.target.value)}
          />
          <Botao type="submit" disabled={salvando}>
            Adicionar etiqueta
          </Botao>
        </form>
        <div className="flex flex-wrap gap-2">
          {etiquetas.dados.map((e) => (
            <span
              key={e.id}
              className="rounded border border-line px-3 py-1 text-sm"
            >
              {e.nome}
            </span>
          ))}
        </div>
      </section>
      <section className="mt-10 space-y-5">
        <h2 className="label-secao">Funis e etapas</h2>
        <form
          className="flex gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser().rpc("criar_funil_lustro", {
                  p_nome: funilNome.trim(),
                }),
              )
            )
              setFunilNome("");
          }}
        >
          <Entrada
            aria-label="Nome do novo funil"
            required
            value={funilNome}
            onChange={(e) => setFunilNome(e.target.value)}
          />
          <Botao type="submit" disabled={salvando}>
            Criar funil completo
          </Botao>
        </form>
        <Escolha
          valor={funil}
          aoMudar={setFunil}
          opcoes={funis.dados}
          todos="Selecione um funil"
        />
        <Tabela
          colunas={["Etapa", "Ordem", "Atenção (horas)", "Crítico (horas)"]}
          vazio={!funil}
        >
          {etapas.dados
            .filter((e) => e.funil_id === funil)
            .sort((a, b) => a.ordem - b.ordem)
            .map((e) => (
              <tr key={e.id}>
                <td>
                  <Entrada
                    aria-label={`Nome da etapa ${e.nome}`}
                    defaultValue={e.nome}
                    onBlur={(v) => {
                      if (v.target.value.trim() && v.target.value !== e.nome)
                        void salvar(() =>
                          supabaseBrowser()
                            .from("etapas_lustro")
                            .update({ nome: v.target.value.trim() })
                            .eq("id", e.id),
                        );
                    }}
                  />
                </td>
                <td>{e.ordem}</td>
                {(
                  ["limite_atencao_horas", "limite_critico_horas"] as const
                ).map((c) => (
                  <td key={c}>
                    <Entrada
                      aria-label={`${c} de ${e.nome}`}
                      className="w-24"
                      type="number"
                      min="1"
                      defaultValue={e[c] ?? ""}
                      onBlur={(v) => {
                        const n = v.target.value
                          ? Number(v.target.value)
                          : null;
                        if (n !== e[c] && (n === null || n > 0))
                          void salvar(() =>
                            supabaseBrowser()
                              .from("etapas_lustro")
                              .update(
                                c === "limite_atencao_horas"
                                  ? { limite_atencao_horas: n }
                                  : { limite_critico_horas: n },
                              )
                              .eq("id", e.id),
                          );
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
        </Tabela>
      </section>
    </Estado>
  );
}
