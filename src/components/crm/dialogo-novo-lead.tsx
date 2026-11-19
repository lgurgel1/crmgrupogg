

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Closer, Etapa, Regra } from "@/lib/crm/tipos";
import {
  OPCOES_DISPOSICAO,
  disposicaoParaRegra,
  disposicaoSeAplica,
  opcoesFaturamento,
  pontosDoFaturamento,
} from "@/lib/crm/pontuacao";
import { Dialogo } from "@/components/ui/dialogo";
import { Botao } from "@/components/ui/botao";
import { Campo, AreaTexto, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";
import { lerNumero } from "@/lib/utils";

const VAZIO = {
  nome: "",
  telefone: "",
  email: "",
  instagram: "",
  empresa: "",
  segmento: "",
  faturamento_faixa: "",
  faturamento_valor: "",
  disposicao: "nao_informado",
  origem: "Cadastro manual",
  observacoes: "",
};

export function DialogoNovoLead({
  aberto,
  aoFechar,
  funilId,
  etapas,
  closers,
  regras,
  aoCriar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  funilId: string;
  etapas: Etapa[];
  closers: Closer[];
  regras: Regra[];
  aoCriar: (leadId: string) => void;
}) {
  const etapasOrdenadas = useMemo(
    () => [...etapas].sort((a, b) => a.ordem - b.ordem),
    [etapas],
  );
  const primeiraEtapa = etapasOrdenadas[0];

  // as faixas vem de scoring_regras_lustro, nunca do codigo, para o texto
  // gravado bater caractere por caractere com o que a funcao compara
  const faixasFaturamento = useMemo(() => opcoesFaturamento(regras), [regras]);

  // o pai troca a key a cada abertura, entao o formulario ja nasce limpo
  const [form, setForm] = useState({ ...VAZIO });
  const [etapaId, setEtapaId] = useState(() => primeiraEtapa?.id ?? "");
  const [closerId, setCloserId] = useState("");
  const [salvando, setSalvando] = useState(false);

  // o formulario do Respondi so pergunta a disposicao nas duas faixas de
  // faturamento de baixo. o cadastro manual espelha isso, senao o operador
  // preenche um campo que a funcao do banco vai ignorar
  const aplicaDisposicao = disposicaoSeAplica(
    pontosDoFaturamento(regras, form.faturamento_faixa || null),
  );

  function alterar(campo: keyof typeof VAZIO, valor: string) {
    setForm((f) => {
      const proximo = { ...f, [campo]: valor };
      if (campo === "faturamento_faixa") {
        const aplica = disposicaoSeAplica(
          pontosDoFaturamento(regras, valor || null),
        );
        if (!aplica) proximo.disposicao = "nao_informado";
      }
      return proximo;
    });
  }

  async function salvar() {
    if (!form.nome.trim()) {
      toast.error("O nome do lead é obrigatório.");
      return;
    }
    if (!etapaId) {
      toast.error("Escolha a etapa de entrada.");
      return;
    }

    setSalvando(true);
    const supabase = supabaseBrowser();

    // quem pontua e o banco, aqui e no webhook. o front so pergunta
    const { data: calculo, error: erroCalculo } = await supabase.rpc(
      "calcular_pontuacao_lustro",
      {
        p_faturamento: (form.faturamento_faixa || null) as string, // o banco aceita null
        p_disposicao: disposicaoParaRegra(form.disposicao) as string,
      },
    );

    if (erroCalculo) {
      setSalvando(false);
      toast.error("Não foi possível calcular a pontuação.", {
        description: erroCalculo.message,
      });
      return;
    }

    const linha = Array.isArray(calculo) ? calculo[0] : null;

    const { data, error } = await supabase
      .from("leads_lustro")
      .insert({
        nome: form.nome.trim(),
        telefone: form.telefone.trim() || null,
        email: form.email.trim() || null,
        instagram: form.instagram.trim() || null,
        empresa: form.empresa.trim() || null,
        segmento: form.segmento.trim() || null,
        faturamento_faixa: form.faturamento_faixa || null,
        faturamento_valor: lerNumero(form.faturamento_valor),
        disposicao: form.disposicao,
        observacoes: form.observacoes.trim() || null,
        origem: form.origem.trim() || "Cadastro manual",
        funil_id: funilId,
        etapa_id: etapaId,
        closer_id: closerId || null,
        pontuacao: linha?.pontos ?? 0,
        categoria: linha?.categoria ?? null,
        // com disposicao nao informada a funcao devolve null,
        // e a coluna nao aceita nulo
        qualificado: linha?.qualificado === true,
      })
      .select("id")
      .single();

    setSalvando(false);

    if (error || !data) {
      toast.error("Não foi possível criar o lead.", {
        description: error?.message,
      });
      return;
    }

    toast.success(
      linha
        ? `Lead criado com ${linha.pontos} pontos, categoria ${linha.categoria}.`
        : "Lead criado.",
    );
    aoCriar(data.id);
    aoFechar();
  }

  return (
    <Dialogo
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Novo lead"
      descricao="Cadastro manual. A pontuação é calculada pelo banco, com as mesmas regras do formulário."
      largura={620}
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao variante="primario" onClick={salvar} disabled={salvando}>
            {salvando ? "Criando" : "Criar lead"}
          </Botao>
        </>
      }
    >
      <p className="label-secao mb-3">Identificação</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="NOME" className="sm:col-span-2">
          <Entrada
            value={form.nome}
            onChange={(e) => alterar("nome", e.target.value)}
            placeholder="Nome de quem preencheu"
            autoFocus
          />
        </Campo>
        <Campo rotulo="TELEFONE COM WHATSAPP">
          <Entrada
            value={form.telefone}
            onChange={(e) => alterar("telefone", e.target.value)}
            placeholder="(11) 90000-0000"
          />
        </Campo>
        <Campo rotulo="EMAIL">
          <Entrada
            type="email"
            value={form.email}
            onChange={(e) => alterar("email", e.target.value)}
          />
        </Campo>
        <Campo rotulo="INSTAGRAM">
          <Entrada
            value={form.instagram}
            onChange={(e) => alterar("instagram", e.target.value)}
            placeholder="@empresa"
          />
        </Campo>
        <Campo rotulo="EMPRESA">
          <Entrada
            value={form.empresa}
            onChange={(e) => alterar("empresa", e.target.value)}
          />
        </Campo>
      </div>

      <p className="label-secao mt-6 mb-3">Qualificação</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo
          rotulo="FATURAMENTO MENSAL"
          dica="Sozinho vale de 0 a 8 pontos, conforme a faixa."
        >
          <Selecao
            valor={form.faturamento_faixa}
            aoMudar={(v) => alterar("faturamento_faixa", v)}
            placeholder="Não informado"
            opcoes={[
              { valor: "", rotulo: "Não informado" },
              ...faixasFaturamento.map((f) => ({
                valor: f.valor,
                rotulo: f.rotulo,
              })),
            ]}
          />
        </Campo>
        <Campo
          rotulo="DISPOSIÇÃO PARA INVESTIR"
          dica={
            aplicaDisposicao
              ? "Sim vale 2 pontos. Quem responde Não nunca fica qualificado."
              : "Não se aplica nesta faixa de faturamento. O formulário nem faz a pergunta."
          }
        >
          <Selecao
            valor={form.disposicao}
            aoMudar={(v) => alterar("disposicao", v)}
            desabilitado={!aplicaDisposicao}
            opcoes={OPCOES_DISPOSICAO.map((o) => ({
              valor: o.valor,
              rotulo: o.rotulo,
            }))}
          />
        </Campo>
        <Campo
          rotulo="FATURAMENTO DECLARADO"
          dica="Valor exato, se souber. Não entra na pontuação."
        >
          <Entrada
            inputMode="decimal"
            value={form.faturamento_valor}
            onChange={(e) => alterar("faturamento_valor", e.target.value)}
            placeholder="30000"
          />
        </Campo>
        <Campo rotulo="SEGMENTO" dica="Informativo. Não entra na pontuação.">
          <Entrada
            value={form.segmento}
            onChange={(e) => alterar("segmento", e.target.value)}
            placeholder="Estética automotiva, lava rápido, película"
          />
        </Campo>
      </div>

      <p className="label-secao mt-6 mb-3">Funil</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="ETAPA DE ENTRADA">
          <Selecao
            valor={etapaId}
            aoMudar={setEtapaId}
            opcoes={etapasOrdenadas.map((e) => ({
              valor: e.id,
              rotulo: e.nome,
            }))}
          />
        </Campo>
        <Campo rotulo="CLOSER">
          <Selecao
            valor={closerId}
            aoMudar={setCloserId}
            opcoes={[
              { valor: "", rotulo: "Sem closer" },
              ...closers.map((c) => ({
                valor: c.id,
                rotulo: c.nome,
                cor: c.cor,
              })),
            ]}
          />
        </Campo>
        <Campo rotulo="ORIGEM">
          <Entrada
            value={form.origem}
            onChange={(e) => alterar("origem", e.target.value)}
          />
        </Campo>
        <Campo rotulo="OBSERVAÇÕES" className="sm:col-span-2">
          <AreaTexto
            rows={3}
            value={form.observacoes}
            onChange={(e) => alterar("observacoes", e.target.value)}
            placeholder="O que já se sabe deste lead"
          />
        </Campo>
      </div>
    </Dialogo>
  );
}
