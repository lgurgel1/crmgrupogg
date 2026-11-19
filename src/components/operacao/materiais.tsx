
import { useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Cabecalho, Estado, erroMensagem, useTabela } from "./base";
export function Materiais() {
  const materiais = useTabela("materiais_lustro");
  const [titulo, setTitulo] = useState(""),
    [descricao, setDescricao] = useState(""),
    [link, setLink] = useState(""),
    [arquivo, setArquivo] = useState<File | null>(null),
    [salvando, setSalvando] = useState(false);
  async function abrir(caminho: string) {
    const { data, error } = await supabaseBrowser()
      .storage.from("materiais-lustro")
      .createSignedUrl(caminho, 300);
    if (error) toast.error(error.message);
    else window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }
  return (
    <Estado fontes={[materiais]}>
      <Cabecalho
        titulo="Apresentação comercial"
        descricao="Materiais de venda, apresentações e links do Método Alto Brilho. Arquivos ficam em armazenamento privado."
      />
      <form
        className="mb-8 max-w-3xl space-y-4 rounded-lg border border-line bg-bg-card p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (salvando) return;
          setSalvando(true);
          const db = supabaseBrowser();
          let caminho: string | null = null;
          try {
            if (!link && !arquivo)
              throw new Error("Informe um link ou selecione um arquivo.");
            if (arquivo) {
              if (arquivo.size > 20 * 1024 * 1024)
                throw new Error("O arquivo deve ter até 20 MB.");
              caminho = `${crypto.randomUUID()}.${arquivo.name.split(".").pop()?.toLowerCase()}`;
              const { error } = await db.storage
                .from("materiais-lustro")
                .upload(caminho, arquivo);
              if (error) throw error;
            }
            const { error } = await db
              .from("materiais_lustro")
              .insert({
                titulo: titulo.trim(),
                descricao: descricao.trim() || null,
                link: link || null,
                arquivo: caminho,
              });
            if (error) throw error;
            materiais.recarregar();
            setTitulo("");
            setDescricao("");
            setLink("");
            setArquivo(null);
            toast.success("Material adicionado.");
          } catch (err) {
            if (caminho)
              await db.storage.from("materiais-lustro").remove([caminho]);
            toast.error(erroMensagem(err));
          } finally {
            setSalvando(false);
          }
        }}
      >
        <Campo rotulo="TÍTULO">
          <Entrada
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </Campo>
        <Campo rotulo="DESCRIÇÃO">
          <AreaTexto
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </Campo>
        <Campo rotulo="LINK">
          <Entrada
            type="url"
            pattern="https?://.*"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </Campo>
        <Campo rotulo="ARQUIVO (PDF, PPTX, PNG OU JPEG, ATÉ 20 MB)">
          <Entrada
            key={arquivo ? "arquivo" : "vazio"}
            type="file"
            accept=".pdf,.pptx,.png,.jpg,.jpeg"
            onChange={(e) => setArquivo(e.target.files?.[0] || null)}
          />
        </Campo>
        <Botao type="submit" variante="primario" disabled={salvando}>
          {salvando ? "Enviando..." : "Adicionar material"}
        </Botao>
      </form>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {materiais.dados.map((m) => (
          <article
            key={m.id}
            className="rounded-lg border border-line bg-bg-card p-5"
          >
            <h2 className="font-bold">{m.titulo}</h2>
            <p className="my-3 whitespace-pre-wrap text-sm text-muted">
              {m.descricao}
            </p>
            <div className="flex gap-2">
              {m.link && /^https?:\/\//i.test(m.link) && (
                <Botao asChild>
                  <a href={m.link} target="_blank" rel="noopener noreferrer">
                    Abrir link
                  </a>
                </Botao>
              )}
              {m.arquivo && (
                <Botao onClick={() => abrir(m.arquivo!)}>Abrir arquivo</Botao>
              )}
            </div>
          </article>
        ))}
      </div>
      {!materiais.dados.length && (
        <p className="text-sm text-muted">
          Adicione o primeiro material comercial no formulário acima.
        </p>
      )}
    </Estado>
  );
}
