import { useMemo, useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Closer, Etapa, Funil, Regra } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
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
  empresa,
  empresas,
  funis,
  funilId,
  etapas,
  closers,
  regras,
  aoCriar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  empresa: Empresa;
  empresas: Empresa[];
  funis: Funil[];
  funilId: string;
  etapas: Etapa[];
  closers: Closer[];
  regras: Regra[];
  aoCriar: (leadId: string) => void;
}) {
  const operacionais = empresas.filter((item) => !item.consolidadora);
  const funilPara = (empresaId: string) => {
    if (empresa.consolidadora) {
      return funis.find(
        (funil) => funil.organizacao_id === empresaId && funil.padrao,
      );
    }
    return (
      funis.find(
        (funil) => funil.id === funilId && funil.organizacao_id === empresaId,
      ) ?? funis.find((funil) => funil.organizacao_id === empresaId && funil.padrao)
    );
  };

  const empresaInicial = empresa.consolidadora ? "" : empresa.id;
  const funilInicial = funilPara(empresaInicial);
  const etapasIniciais = etapas
    .filter((etapa) => etapa.funil_id === funilInicial?.id)
    .sort((a, b) => a.ordem - b.ordem);
  const etapaInicial = empresa.consolidadora
    ? etapasIniciais.find((etapa) => etapa.chave === "novo")
    : etapasIniciais[0];

  const [form, setForm] = useState({ ...VAZIO });
  const [empresaDestinoId, setEmpresaDestinoId] = useState(empresaInicial);
  const [etapaId, setEtapaId] = useState(etapaInicial?.id ?? "");
  const [closerId, setCloserId] = useState("");
  const [salvando, setSalvando] = useState(false);

  const funilDestino = funilPara(empresaDestinoId);
  const etapasOrdenadas = useMemo(
    () =>
      etapas
        .filter((etapa) => etapa.funil_id === funilDestino?.id)
        .sort((a, b) => a.ordem - b.ordem),
    [etapas, funilDestino?.id],
  );
  const closersDaEmpresa = closers.filter(
    (closer) => closer.organizacao_id === empresaDestinoId,
  );

  const faixasFaturamento = useMemo(() => opcoesFaturamento(regras), [regras]);
  const aplicaDisposicao = disposicaoSeAplica(
    pontosDoFaturamento(regras, form.faturamento_faixa || null),
  );

  function alterar(campo: keyof typeof VAZIO, valor: string) {
    setForm((atual) => {
      const proximo = { ...atual, [campo]: valor };
      if (campo === "faturamento_faixa") {
        const aplica = disposicaoSeAplica(
          pontosDoFaturamento(regras, valor || null),
        );
        if (!aplica) proximo.disposicao = "nao_informado";
      }
      return proximo;
    });
  }

  function trocarEmpresa(id: string) {
    const novoFunil = funis.find(
      (funil) => funil.organizacao_id === id && funil.padrao,
    );
    const novaEtapa = etapas.find(
      (etapa) => etapa.funil_id === novoFunil?.id && etapa.chave === "novo",
    );
    setEmpresaDestinoId(id);
    setEtapaId(novaEtapa?.id ?? "");
    setCloserId("");
  }

  async function salvar() {
    if (!form.nome.trim()) {
      toast.error("O nome do lead é obrigatório.");
      return;
    }
    if (!empresaDestinoId) {
      toast.error("Escolha a empresa do grupo.");
      return;
    }
    if (!funilDestino) {
      toast.error("A empresa escolhida não tem um funil padrão ativo.");
      return;
    }
    if (!etapaId) {
      toast.error("Escolha a etapa de entrada.");
      return;
    }
    const etapaEscolhida = etapas.find((etapa) => etapa.id === etapaId);
    if (!etapaEscolhida || etapaEscolhida.funil_id !== funilDestino.id) {
      toast.error("A etapa não pertence ao funil da empresa escolhida.");
      return;
    }
    if (empresa.consolidadora && etapaEscolhida.chave !== "novo") {
      toast.error("Na visão do Grupo GG, o lead entra na etapa Novo.");
      return;
    }

    setSalvando(true);
    const supabase = supabaseBrowser();
    const { data: calculo, error: erroCalculo } = await supabase.rpc(
      "calcular_pontuacao_lustro",
      {
        p_faturamento: (form.faturamento_faixa || null) as string,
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
        organizacao_id: empresaDestinoId,
        funil_id: funilDestino.id,
        etapa_id: etapaId,
        closer_id: closerId || null,
        pontuacao: linha?.pontos ?? 0,
        categoria: linha?.categoria ?? null,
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
        {empresa.consolidadora ? (
          <Campo rotulo="EMPRESA DO GRUPO *" className="sm:col-span-2">
            <Selecao
              valor={empresaDestinoId}
              aoMudar={trocarEmpresa}
              placeholder="Escolha Lustro ou VoaTech"
              opcoes={operacionais.map((item) => ({
                valor: item.id,
                rotulo: item.nome,
                cor: item.cor,
              }))}
            />
          </Campo>
        ) : null}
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
        <Campo rotulo="EMPRESA / NEGÓCIO DO LEAD">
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
              ...faixasFaturamento.map((f) => ({ valor: f.valor, rotulo: f.rotulo })),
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
            opcoes={OPCOES_DISPOSICAO.map((o) => ({ valor: o.valor, rotulo: o.rotulo }))}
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
            placeholder="Estética automotiva, agência de viagens"
          />
        </Campo>
      </div>

      <p className="label-secao mt-6 mb-3">Funil</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo
          rotulo="ETAPA DE ENTRADA"
          dica={empresa.consolidadora ? "Na visão consolidada, a entrada é sempre em Novo." : undefined}
        >
          <Selecao
            valor={etapaId}
            aoMudar={setEtapaId}
            desabilitado={empresa.consolidadora}
            placeholder="Escolha primeiro a empresa"
            opcoes={etapasOrdenadas.map((etapa) => ({ valor: etapa.id, rotulo: etapa.nome }))}
          />
        </Campo>
        <Campo rotulo="RESPONSÁVEL (QUEM VAI TRATAR)">
          <Selecao
            valor={closerId}
            aoMudar={setCloserId}
            desabilitado={!empresaDestinoId}
            placeholder="Escolha primeiro a empresa"
            opcoes={[
              { valor: "", rotulo: "Sem responsável" },
              ...closersDaEmpresa.map((closer) => ({
                valor: closer.id,
                rotulo: closer.nome,
                cor: closer.cor,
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
