# Grupo GG: plano de evolução do CRM Lustro

O CRM atual vira o Grupo GG. Ele passa a cuidar da Lustro e da VoaTech no mesmo sistema, sem apagar nem refazer nada do que já existe no seu Supabase.

## O que existe hoje (auditoria feita)
- 93 leads, 1 funil com 12 etapas, 259 registros no histórico, 7 reuniões e 17 lançamentos no financeiro. Também 1 closer, regras de pontuação e 103 eventos do Respondi.
- Clientes, propostas, metas, tarefas, materiais e investimento em mídia estão vazios.
- Todas as tabelas são da Lustro (nome `*_lustro`). Qualquer usuário logado lê tudo, porque ainda não há separação por empresa nem por papel.
- Ações do banco que já funcionam e continuam valendo: pontuação, agendamento, follow-up, passagem de bastão e mudança de etapa.

## Como vamos entregar (em fases, cada uma testada antes da próxima)

**Fase 1: base multiempresa e novo visual (esta primeira entrega)**
- Cadastro das empresas: Grupo GG, Lustro e VoaTech, já preparado para empresas futuras.
- Cada registro passa a ter a empresa dona. Os dados atuais vão para a Lustro (ver a pergunta abaixo). O que não der para saber de quem é fica como "pendente de classificação".
- Papéis de acesso (Administrador do Grupo, Gestor, Comercial, Operacional) e o vínculo de cada usuário às empresas. As regras de acesso passam a valer no próprio banco: quem só tem a Lustro não vê nada da VoaTech.
- O seu usuário atual vira Administrador do Grupo, para não perder acesso.
- Seletor global (Grupo GG, Lustro ou VoaTech) que continua escolhido enquanto você navega.
- Identidade visual nova: grafite escuro com azul elétrico, vermelho para a Lustro e laranja para a VoaTech, fonte Inter, menu lateral que recolhe e animações discretas.
- O menu novo segue o prompt. As telas atuais que funcionam continuam e só mudam de lugar no menu.

**Fase 2: financeiro de verdade**
- Contratos MRR e TCV, parcelas a receber e recebimentos separados. Assim, "contratado", "previsto" e "recebido" nunca se confundem.
- Despesas fixas e variáveis, com repetição mensal que não duplica e rateio configurável das despesas do grupo.
- Resultado, margem, fluxo de caixa e movimentação do MRR.
- Os 17 lançamentos financeiros atuais são mantidos e aparecem nas telas novas.

**Fase 3: comercial**
- Pipeline com as etapas personalizáveis por empresa. O funil atual da Lustro fica como está.
- Conversão de negócio fechado em cliente, contrato e parcelas, numa operação só e sem duplicar.
- Motivos de perda, origem dos leads e indicadores comerciais.

**Fase 4: gestão**
- Visão 360° do cliente, renovações com histórico, metas com cálculo de ritmo por dia útil, e projetos, tarefas e entregáveis.

**Fase 5: inteligência**
- Painel executivo completo, relatórios com exportação em CSV, central de notificações e automações.

## Garantias
- Nenhuma tabela é apagada ou renomeada e nenhum dado é sobrescrito. Mudanças no banco só acrescentam.
- Nada de números fictícios: telas sem dados mostram um aviso de "vazio".
- A entrada de leads do Respondi continua funcionando como está.

## Detalhes técnicos
- Novas tabelas `gg_organizacoes`, `gg_membros` (usuário, empresa e papel) e `gg_user_roles`, com a função `gg_tem_acesso(org)` com privilégios de dono (security definer). As tabelas `*_lustro` ganham a coluna `organizacao_id` (permite vazio e é preenchida para os registros atuais). As regras de acesso passam de "qualquer logado" para "membro da empresa", e o administrador vê tudo.
- As tabelas de financeiro que surgirem depois (`gg_contratos`, `gg_recebiveis`, `gg_recebimentos`, `gg_despesas`, `gg_rateios`) vão guardar dinheiro em `numeric(14,2)`.
- A fórmula de MRR, o cálculo de ritmo das metas e o rateio vão ter testes automáticos.
