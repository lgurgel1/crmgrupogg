export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      cadencia_eventos_lustro: {
        Row: {
          cadencia_id: string | null
          criado_em: string
          id: string
          lead_id: string
          passo_ordem: number | null
          tipo: string
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          cadencia_id?: string | null
          criado_em?: string
          id?: string
          lead_id: string
          passo_ordem?: number | null
          tipo: string
          usuario?: string | null
        }
        Update: {
          cadencia_id?: string | null
          criado_em?: string
          id?: string
          lead_id?: string
          passo_ordem?: number | null
          tipo?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadencia_eventos_lustro_cadencia_id_fkey"
            columns: ["cadencia_id"]
            isOneToOne: false
            referencedRelation: "cadencias_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadencia_eventos_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadencia_eventos_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      cadencia_passos_lustro: {
        Row: {
          acao: string | null
          agendamento: string
          atraso_minutos: number
          cadencia_id: string
          canal: string
          dia: number
          exige_ligacao: boolean
          hora_local: string | null
          id: string
          instrucoes: string | null
          mensagem: string | null
          mensagem_hotel: string | null
          objetivo: string | null
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          acao?: string | null
          agendamento?: string
          atraso_minutos?: number
          cadencia_id: string
          canal?: string
          dia?: number
          exige_ligacao?: boolean
          hora_local?: string | null
          id?: string
          instrucoes?: string | null
          mensagem?: string | null
          mensagem_hotel?: string | null
          objetivo?: string | null
          ordem: number
          titulo: string
        }
        Update: {
          acao?: string | null
          agendamento?: string
          atraso_minutos?: number
          cadencia_id?: string
          canal?: string
          dia?: number
          exige_ligacao?: boolean
          hora_local?: string | null
          id?: string
          instrucoes?: string | null
          mensagem?: string | null
          mensagem_hotel?: string | null
          objetivo?: string | null
          ordem?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadencia_passos_lustro_cadencia_id_fkey"
            columns: ["cadencia_id"]
            isOneToOne: false
            referencedRelation: "cadencias_lustro"
            referencedColumns: ["id"]
          },
        ]
      }
      cadencias_lustro: {
        Row: {
          ativa: boolean
          criado_em: string
          etapa_fim_chave: string
          id: string
          nome: string
          organizacao_id: string
          padrao: boolean
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          criado_em?: string
          etapa_fim_chave?: string
          id?: string
          nome: string
          organizacao_id: string
          padrao?: boolean
        }
        Update: {
          ativa?: boolean
          criado_em?: string
          etapa_fim_chave?: string
          id?: string
          nome?: string
          organizacao_id?: string
          padrao?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cadencias_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_lustro: {
        Row: {
          atualizado_em: string
          briefing: string | null
          cidade: string | null
          cnpj: string | null
          criado_em: string
          data_pagamento: string | null
          duracao_contrato_meses: number | null
          email: string | null
          empresa: string | null
          faturamento_mensal: number | null
          fim_contrato: string | null
          id: string
          inicio_contrato: string | null
          instagram: string | null
          lead_id: string | null
          nome: string
          nps: number | null
          organizacao_id: string | null
          plano: string | null
          responsavel: string | null
          status: string
          telefone: string | null
          valor_mensal: number | null
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          briefing?: string | null
          cidade?: string | null
          cnpj?: string | null
          criado_em?: string
          data_pagamento?: string | null
          duracao_contrato_meses?: number | null
          email?: string | null
          empresa?: string | null
          faturamento_mensal?: number | null
          fim_contrato?: string | null
          id?: string
          inicio_contrato?: string | null
          instagram?: string | null
          lead_id?: string | null
          nome: string
          nps?: number | null
          organizacao_id?: string | null
          plano?: string | null
          responsavel?: string | null
          status?: string
          telefone?: string | null
          valor_mensal?: number | null
          valor_pago?: number | null
        }
        Update: {
          atualizado_em?: string
          briefing?: string | null
          cidade?: string | null
          cnpj?: string | null
          criado_em?: string
          data_pagamento?: string | null
          duracao_contrato_meses?: number | null
          email?: string | null
          empresa?: string | null
          faturamento_mensal?: number | null
          fim_contrato?: string | null
          id?: string
          inicio_contrato?: string | null
          instagram?: string | null
          lead_id?: string | null
          nome?: string
          nps?: number | null
          organizacao_id?: string | null
          plano?: string | null
          responsavel?: string | null
          status?: string
          telefone?: string | null
          valor_mensal?: number | null
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "clientes_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      closers_lustro: {
        Row: {
          ativo: boolean
          cor: string
          criado_em: string
          email: string | null
          id: string
          nome: string
          organizacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string
          criado_em?: string
          email?: string | null
          id?: string
          nome: string
          organizacao_id?: string | null
        }
        Update: {
          ativo?: boolean
          cor?: string
          criado_em?: string
          email?: string | null
          id?: string
          nome?: string
          organizacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closers_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas_lustro: {
        Row: {
          chave: string
          funil_id: string
          id: string
          limite_atencao_horas: number | null
          limite_critico_horas: number | null
          nome: string
          ordem: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          funil_id: string
          id?: string
          limite_atencao_horas?: number | null
          limite_critico_horas?: number | null
          nome: string
          ordem: number
          tipo?: string
        }
        Update: {
          chave?: string
          funil_id?: string
          id?: string
          limite_atencao_horas?: number | null
          limite_critico_horas?: number | null
          nome?: string
          ordem?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "etapas_lustro_funil_id_fkey"
            columns: ["funil_id"]
            isOneToOne: false
            referencedRelation: "funis_lustro"
            referencedColumns: ["id"]
          },
        ]
      }
      etiquetas_lustro: {
        Row: {
          cor: string
          id: string
          nome: string
          organizacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          cor?: string
          id?: string
          nome: string
          organizacao_id?: string | null
        }
        Update: {
          cor?: string
          id?: string
          nome?: string
          organizacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "etiquetas_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lustro: {
        Row: {
          atualizado_em: string
          cancelado: boolean
          categoria: string | null
          cliente_id: string | null
          competencia: string
          criado_em: string
          descricao: string
          id: string
          lead_id: string | null
          organizacao_id: string | null
          pago_em: string | null
          recorrente: boolean
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cancelado?: boolean
          categoria?: string | null
          cliente_id?: string | null
          competencia: string
          criado_em?: string
          descricao: string
          id?: string
          lead_id?: string | null
          organizacao_id?: string | null
          pago_em?: string | null
          recorrente?: boolean
          tipo: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          cancelado?: boolean
          categoria?: string | null
          cliente_id?: string | null
          competencia?: string
          criado_em?: string
          descricao?: string
          id?: string
          lead_id?: string | null
          organizacao_id?: string | null
          pago_em?: string | null
          recorrente?: boolean
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lustro_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "financeiro_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      funis_lustro: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          organizacao_id: string | null
          padrao: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          organizacao_id?: string | null
          padrao?: boolean
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          organizacao_id?: string | null
          padrao?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "funis_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_contratos: {
        Row: {
          atualizado_em: string
          cancelado_em: string | null
          cliente_id: string | null
          criado_em: string
          dia_vencimento: number | null
          fechado_em: string
          fim: string | null
          forma_pagamento: string | null
          id: string
          inicio: string
          lead_id: string | null
          link_contrato: string | null
          observacoes: string | null
          organizacao_id: string
          parcelas: number
          responsavel_comercial: string | null
          responsavel_conta: string | null
          status: string
          tipo: string
          titulo: string
          valor_mensal: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cancelado_em?: string | null
          cliente_id?: string | null
          criado_em?: string
          dia_vencimento?: number | null
          fechado_em?: string
          fim?: string | null
          forma_pagamento?: string | null
          id?: string
          inicio: string
          lead_id?: string | null
          link_contrato?: string | null
          observacoes?: string | null
          organizacao_id: string
          parcelas?: number
          responsavel_comercial?: string | null
          responsavel_conta?: string | null
          status?: string
          tipo: string
          titulo: string
          valor_mensal?: number | null
          valor_total?: number | null
        }
        Update: {
          atualizado_em?: string
          cancelado_em?: string | null
          cliente_id?: string | null
          criado_em?: string
          dia_vencimento?: number | null
          fechado_em?: string
          fim?: string | null
          forma_pagamento?: string | null
          id?: string
          inicio?: string
          lead_id?: string | null
          link_contrato?: string | null
          observacoes?: string | null
          organizacao_id?: string
          parcelas?: number
          responsavel_comercial?: string | null
          responsavel_conta?: string | null
          status?: string
          tipo?: string
          titulo?: string
          valor_mensal?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "gg_contratos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_contratos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_contratos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "gg_contratos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_despesas: {
        Row: {
          atualizado_em: string
          categoria: string
          cliente_id: string | null
          comprovante: string | null
          criado_em: string
          data: string
          descricao: string
          forma_pagamento: string | null
          id: string
          natureza: string
          observacoes: string | null
          organizacao_id: string
          origem_id: string | null
          pago_em: string | null
          recorrente: boolean
          responsavel: string | null
          status: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          categoria: string
          cliente_id?: string | null
          comprovante?: string | null
          criado_em?: string
          data: string
          descricao: string
          forma_pagamento?: string | null
          id?: string
          natureza: string
          observacoes?: string | null
          organizacao_id: string
          origem_id?: string | null
          pago_em?: string | null
          recorrente?: boolean
          responsavel?: string | null
          status?: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          categoria?: string
          cliente_id?: string | null
          comprovante?: string | null
          criado_em?: string
          data?: string
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          natureza?: string
          observacoes?: string | null
          organizacao_id?: string
          origem_id?: string | null
          pago_em?: string | null
          recorrente?: boolean
          responsavel?: string | null
          status?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "gg_despesas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_despesas_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_despesas_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "gg_despesas"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_membros: {
        Row: {
          criado_em: string
          id: string
          organizacao_id: string
          papel: Database["public"]["Enums"]["gg_papel"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          organizacao_id: string
          papel: Database["public"]["Enums"]["gg_papel"]
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          organizacao_id?: string
          papel?: Database["public"]["Enums"]["gg_papel"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gg_membros_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_organizacoes: {
        Row: {
          ativo: boolean
          consolidadora: boolean
          cor: string
          criado_em: string
          id: string
          nome: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          consolidadora?: boolean
          cor: string
          criado_em?: string
          id?: string
          nome: string
          slug: string
        }
        Update: {
          ativo?: boolean
          consolidadora?: boolean
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
          slug?: string
        }
        Relationships: []
      }
      gg_rateios: {
        Row: {
          criado_em: string
          data: string | null
          despesa_id: string
          id: string
          organizacao_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data?: string | null
          despesa_id: string
          id?: string
          organizacao_id: string
          valor: number
        }
        Update: {
          criado_em?: string
          data?: string | null
          despesa_id?: string
          id?: string
          organizacao_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "gg_rateios_despesa_id_fkey"
            columns: ["despesa_id"]
            isOneToOne: false
            referencedRelation: "gg_despesas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_rateios_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_recebiveis: {
        Row: {
          atualizado_em: string
          contrato_id: string
          criado_em: string
          id: string
          numero: number
          observacoes: string | null
          organizacao_id: string
          recebido_em: string | null
          status: string
          valor: number
          valor_recebido: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          contrato_id: string
          criado_em?: string
          id?: string
          numero?: number
          observacoes?: string | null
          organizacao_id: string
          recebido_em?: string | null
          status?: string
          valor: number
          valor_recebido?: number
          vencimento: string
        }
        Update: {
          atualizado_em?: string
          contrato_id?: string
          criado_em?: string
          id?: string
          numero?: number
          observacoes?: string | null
          organizacao_id?: string
          recebido_em?: string | null
          status?: string
          valor?: number
          valor_recebido?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "gg_recebiveis_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "gg_contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gg_recebiveis_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gg_user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      interacoes_lustro: {
        Row: {
          criado_em: string
          de: string | null
          descricao: string | null
          id: string
          lead_id: string
          para: string | null
          tipo: string
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          de?: string | null
          descricao?: string | null
          id?: string
          lead_id: string
          para?: string | null
          tipo: string
          usuario?: string | null
        }
        Update: {
          criado_em?: string
          de?: string | null
          descricao?: string | null
          id?: string
          lead_id?: string
          para?: string | null
          tipo?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interacoes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interacoes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      investimento_midia_lustro: {
        Row: {
          campanha: string | null
          criado_em: string
          data: string
          id: string
          organizacao_id: string | null
          plataforma: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          campanha?: string | null
          criado_em?: string
          data: string
          id?: string
          organizacao_id?: string | null
          plataforma?: string
          valor: number
        }
        Update: {
          campanha?: string | null
          criado_em?: string
          data?: string
          id?: string
          organizacao_id?: string | null
          plataforma?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "investimento_midia_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_etiquetas_lustro: {
        Row: {
          etiqueta_id: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          etiqueta_id: string
          lead_id: string
        }
        Update: {
          etiqueta_id?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_etiquetas_lustro_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "etiquetas_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_etiquetas_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_etiquetas_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      leads_lustro: {
        Row: {
          ad_name: string | null
          adset_name: string | null
          atualizado_em: string
          bant: NonNullable<Json>
          briefing_closer: string | null
          cadencia_id: string | null
          cadencia_iniciada_em: string | null
          cadencia_passo: number | null
          cadencia_status: string | null
          campaign_name: string | null
          categoria: string | null
          closer_id: string | null
          criado_em: string
          disposicao: string | null
          email: string | null
          empresa: string | null
          etapa_alterada_em: string
          etapa_id: string
          faturamento_faixa: string | null
          faturamento_valor: number | null
          funil_id: string
          id: string
          instagram: string | null
          ja_investe: string | null
          lembrete_enviado_em: string | null
          motivo_perda: string | null
          nome: string
          observacoes: string | null
          organizacao_id: string | null
          origem: string | null
          origem_texto: string | null
          payload_bruto: Json | null
          pontuacao: number
          primeira_ligacao_em: string | null
          primeiro_contato_em: string | null
          proxima_acao_em: string | null
          proximo_contato_em: string | null
          qualificado: boolean
          recebido_em: string
          respostas: NonNullable<Json>
          retorno_nota: string | null
          reuniao_em: string | null
          segmento: string | null
          telefone: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          valor_fechado: number | null
          valor_negociacao: number | null
        }
        ComputedFields: never
        Insert: {
          ad_name?: string | null
          adset_name?: string | null
          atualizado_em?: string
          bant?: NonNullable<Json>
          briefing_closer?: string | null
          cadencia_id?: string | null
          cadencia_iniciada_em?: string | null
          cadencia_passo?: number | null
          cadencia_status?: string | null
          campaign_name?: string | null
          categoria?: string | null
          closer_id?: string | null
          criado_em?: string
          disposicao?: string | null
          email?: string | null
          empresa?: string | null
          etapa_alterada_em?: string
          etapa_id: string
          faturamento_faixa?: string | null
          faturamento_valor?: number | null
          funil_id: string
          id?: string
          instagram?: string | null
          ja_investe?: string | null
          lembrete_enviado_em?: string | null
          motivo_perda?: string | null
          nome: string
          observacoes?: string | null
          organizacao_id?: string | null
          origem?: string | null
          origem_texto?: string | null
          payload_bruto?: Json | null
          pontuacao?: number
          primeira_ligacao_em?: string | null
          primeiro_contato_em?: string | null
          proxima_acao_em?: string | null
          proximo_contato_em?: string | null
          qualificado?: boolean
          recebido_em?: string
          respostas?: NonNullable<Json>
          retorno_nota?: string | null
          reuniao_em?: string | null
          segmento?: string | null
          telefone?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          valor_fechado?: number | null
          valor_negociacao?: number | null
        }
        Update: {
          ad_name?: string | null
          adset_name?: string | null
          atualizado_em?: string
          bant?: NonNullable<Json>
          briefing_closer?: string | null
          cadencia_id?: string | null
          cadencia_iniciada_em?: string | null
          cadencia_passo?: number | null
          cadencia_status?: string | null
          campaign_name?: string | null
          categoria?: string | null
          closer_id?: string | null
          criado_em?: string
          disposicao?: string | null
          email?: string | null
          empresa?: string | null
          etapa_alterada_em?: string
          etapa_id?: string
          faturamento_faixa?: string | null
          faturamento_valor?: number | null
          funil_id?: string
          id?: string
          instagram?: string | null
          ja_investe?: string | null
          lembrete_enviado_em?: string | null
          motivo_perda?: string | null
          nome?: string
          observacoes?: string | null
          organizacao_id?: string | null
          origem?: string | null
          origem_texto?: string | null
          payload_bruto?: Json | null
          pontuacao?: number
          primeira_ligacao_em?: string | null
          primeiro_contato_em?: string | null
          proxima_acao_em?: string | null
          proximo_contato_em?: string | null
          qualificado?: boolean
          recebido_em?: string
          respostas?: NonNullable<Json>
          retorno_nota?: string | null
          reuniao_em?: string | null
          segmento?: string | null
          telefone?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          valor_fechado?: number | null
          valor_negociacao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_lustro_cadencia_id_fkey"
            columns: ["cadencia_id"]
            isOneToOne: false
            referencedRelation: "cadencias_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_funil_id_fkey"
            columns: ["funil_id"]
            isOneToOne: false
            referencedRelation: "funis_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ligacoes_lustro: {
        Row: {
          atendeu: boolean
          cadencia_passo: number | null
          closer_id: string | null
          criado_em: string
          descricao: string | null
          id: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          atendeu: boolean
          cadencia_passo?: number | null
          closer_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          lead_id: string
        }
        Update: {
          atendeu?: boolean
          cadencia_passo?: number | null
          closer_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ligacoes_lustro_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ligacoes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ligacoes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      materiais_lustro: {
        Row: {
          arquivo: string | null
          criado_em: string
          descricao: string | null
          id: string
          link: string | null
          organizacao_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          link?: string | null
          organizacao_id?: string | null
          titulo: string
        }
        Update: {
          arquivo?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          link?: string | null
          organizacao_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "materiais_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_lustro: {
        Row: {
          alvo: number
          area: string
          closer_id: string | null
          criado_em: string
          id: string
          indicador: string
          organizacao_id: string | null
          periodo: string
        }
        ComputedFields: never
        Insert: {
          alvo: number
          area: string
          closer_id?: string | null
          criado_em?: string
          id?: string
          indicador: string
          organizacao_id?: string | null
          periodo: string
        }
        Update: {
          alvo?: number
          area?: string
          closer_id?: string | null
          criado_em?: string
          id?: string
          indicador?: string
          organizacao_id?: string | null
          periodo?: string
        }
        Relationships: [
          {
            foreignKeyName: "metas_lustro_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_documentos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          categoria: string
          conteudo_md: string
          criado_em: string
          descricao: string | null
          etapas_chaves: string[]
          id: string
          modo_ligacao: boolean
          ordem: number
          organizacao_id: string
          slug: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          categoria: string
          conteudo_md?: string
          criado_em?: string
          descricao?: string | null
          etapas_chaves?: string[]
          id?: string
          modo_ligacao?: boolean
          ordem?: number
          organizacao_id: string
          slug: string
          titulo: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          categoria?: string
          conteudo_md?: string
          criado_em?: string
          descricao?: string | null
          etapas_chaves?: string[]
          id?: string
          modo_ligacao?: boolean
          ordem?: number
          organizacao_id?: string
          slug?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_documentos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      propostas_lustro: {
        Row: {
          atualizado_em: string
          criado_em: string
          enviada_em: string | null
          id: string
          lead_id: string
          link: string | null
          observacoes: string | null
          organizacao_id: string | null
          plano: string | null
          status: string
          titulo: string
          validade: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          enviada_em?: string | null
          id?: string
          lead_id: string
          link?: string | null
          observacoes?: string | null
          organizacao_id?: string | null
          plano?: string | null
          status?: string
          titulo: string
          validade?: string | null
          valor: number
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          enviada_em?: string | null
          id?: string
          lead_id?: string
          link?: string | null
          observacoes?: string | null
          organizacao_id?: string | null
          plano?: string | null
          status?: string
          titulo?: string
          validade?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "propostas_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "propostas_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      reunioes_lustro: {
        Row: {
          atualizado_em: string
          closer_id: string | null
          confirmada_em: string | null
          criado_em: string
          fim: string
          id: string
          inicio: string
          lead_id: string | null
          link_reuniao: string | null
          notas: string | null
          organizacao_id: string | null
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          closer_id?: string | null
          confirmada_em?: string | null
          criado_em?: string
          fim: string
          id?: string
          inicio: string
          lead_id?: string | null
          link_reuniao?: string | null
          notas?: string | null
          organizacao_id?: string | null
          status?: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          closer_id?: string | null
          confirmada_em?: string | null
          criado_em?: string
          fim?: string
          id?: string
          inicio?: string
          lead_id?: string | null
          link_reuniao?: string | null
          notas?: string | null
          organizacao_id?: string | null
          status?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "reunioes_lustro_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reunioes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reunioes_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "reunioes_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      scoring_faixas_lustro: {
        Row: {
          categoria: string
          cor: string
          id: string
          pontos_max: number
          pontos_min: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          cor: string
          id?: string
          pontos_max: number
          pontos_min: number
        }
        Update: {
          categoria?: string
          cor?: string
          id?: string
          pontos_max?: number
          pontos_min?: number
        }
        Relationships: []
      }
      scoring_regras_lustro: {
        Row: {
          ativo: boolean
          campo: string
          id: string
          pontos: number
          valor: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          campo: string
          id?: string
          pontos: number
          valor: string
        }
        Update: {
          ativo?: boolean
          campo?: string
          id?: string
          pontos?: number
          valor?: string
        }
        Relationships: []
      }
      tarefas_lustro: {
        Row: {
          atualizado_em: string
          cliente_id: string | null
          concluida_em: string | null
          criado_em: string
          descricao: string | null
          id: string
          organizacao_id: string | null
          prazo: string | null
          prioridade: string | null
          responsavel: string | null
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_id?: string | null
          concluida_em?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          organizacao_id?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel?: string | null
          status?: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string | null
          concluida_em?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          organizacao_id?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel?: string | null
          status?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_lustro_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_eventos_lustro: {
        Row: {
          criado_em: string
          erro: string | null
          id: string
          lead_id: string | null
          origem: string
          payload: NonNullable<Json>
          processado: boolean
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          erro?: string | null
          id?: string
          lead_id?: string | null
          origem?: string
          payload: NonNullable<Json>
          processado?: boolean
        }
        Update: {
          criado_em?: string
          erro?: string | null
          id?: string
          lead_id?: string | null
          origem?: string
          payload?: NonNullable<Json>
          processado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "webhook_eventos_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_eventos_lustro_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "vw_metricas_leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
    }
    Views: {
      vw_cadencia_fila: {
        Row: {
          cadencia_id: string | null
          cadencia_passo: number | null
          canal: string | null
          categoria: string | null
          closer_id: string | null
          eh_teste: boolean | null
          empresa: string | null
          etapa_id: string | null
          exige_ligacao: boolean | null
          funil_id: string | null
          instagram: string | null
          lead_id: string | null
          minutos_atraso: number | null
          nome: string | null
          organizacao_id: string | null
          passo_dia: number | null
          passo_titulo: string | null
          primeira_ligacao_em: string | null
          proxima_acao_em: string | null
          recebido_em: string | null
          retorno_nota: string | null
          reuniao_id: string | null
          reuniao_inicio: string | null
          segmento: string | null
          telefone: string | null
          tipo_acao: string | null
          total_passos: number | null
          vencido: boolean | null
          whatsapp: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_cadencia_fila_base: {
        Row: {
          cadencia_id: string | null
          cadencia_passo: number | null
          canal: string | null
          categoria: string | null
          closer_id: string | null
          empresa: string | null
          etapa_id: string | null
          exige_ligacao: boolean | null
          funil_id: string | null
          instagram: string | null
          lead_id: string | null
          nome: string | null
          organizacao_id: string | null
          passo_dia: number | null
          passo_titulo: string | null
          primeira_ligacao_em: string | null
          proxima_acao_em: string | null
          recebido_em: string | null
          retorno_nota: string | null
          reuniao_id: string | null
          reuniao_inicio: string | null
          segmento: string | null
          telefone: string | null
          tipo_acao: string | null
          total_passos: number | null
          whatsapp: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_metricas_leads: {
        Row: {
          ad_name: string | null
          adset_name: string | null
          cadencia_passo: number | null
          cadencia_status: string | null
          campaign_name: string | null
          categoria: string | null
          closer_id: string | null
          eh_teste: boolean | null
          etapa_chave: string | null
          funil_id: string | null
          ganho: boolean | null
          lead_id: string | null
          ligacoes_atendidas: number | null
          nome: string | null
          organizacao_id: string | null
          origem: string | null
          passo_resposta: number | null
          perdido: boolean | null
          primeira_ligacao_em: string | null
          primeiro_contato_em: string | null
          recebido_em: string | null
          reuniao_realizada: boolean | null
          segmento: string | null
          segundos_ate_primeira_ligacao: number | null
          teve_reuniao: boolean | null
          total_ligacoes: number | null
          utm_source: string | null
          valor_fechado: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "leads_lustro_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_funil_id_fkey"
            columns: ["funil_id"]
            isOneToOne: false
            referencedRelation: "funis_lustro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lustro_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "gg_organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      agendar_reuniao_lustro: {
        Args: {
          p_closer_id: string
          p_fim: string
          p_inicio: string
          p_lead_id: string
        }
        Returns: string
      }
      alterar_proposta_lustro: {
        Args: { p_proposta_id: string; p_status: string }
        Returns: undefined
      }
      atualizar_reuniao_lustro: {
        Args: { p_notas?: string; p_reuniao_id: string; p_status: string }
        Returns: undefined
      }
      cadencia_adiar: {
        Args: { p_lead_id: string; p_minutos: number }
        Returns: string
      }
      cadencia_agendar_retorno: {
        Args: { p_lead_id: string; p_nota?: string; p_quando: string }
        Returns: Json
      }
      cadencia_agendar_retorno_local: {
        Args: {
          p_data: string
          p_hora: string
          p_lead_id: string
          p_nota?: string
        }
        Returns: Json
      }
      cadencia_calcular_horario: {
        Args: {
          p_base: string
          p_inicio: string
          p_passo: Omit<
            Database["public"]["Tables"]["cadencia_passos_lustro"]["Row"],
            Database["public"]["Tables"]["cadencia_passos_lustro"]["ComputedFields"]
          >
        }
        Returns: string
      }
      cadencia_checar_acesso: {
        Args: { p_lead_id: string }
        Returns: {
          ad_name: string | null
          adset_name: string | null
          atualizado_em: string
          bant: NonNullable<Json>
          briefing_closer: string | null
          cadencia_id: string | null
          cadencia_iniciada_em: string | null
          cadencia_passo: number | null
          cadencia_status: string | null
          campaign_name: string | null
          categoria: string | null
          closer_id: string | null
          criado_em: string
          disposicao: string | null
          email: string | null
          empresa: string | null
          etapa_alterada_em: string
          etapa_id: string
          faturamento_faixa: string | null
          faturamento_valor: number | null
          funil_id: string
          id: string
          instagram: string | null
          ja_investe: string | null
          lembrete_enviado_em: string | null
          motivo_perda: string | null
          nome: string
          observacoes: string | null
          organizacao_id: string | null
          origem: string | null
          origem_texto: string | null
          payload_bruto: Json | null
          pontuacao: number
          primeira_ligacao_em: string | null
          primeiro_contato_em: string | null
          proxima_acao_em: string | null
          proximo_contato_em: string | null
          qualificado: boolean
          recebido_em: string
          respostas: NonNullable<Json>
          retorno_nota: string | null
          reuniao_em: string | null
          segmento: string | null
          telefone: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          valor_fechado: number | null
          valor_negociacao: number | null
        }
        SetofOptions: {
          from: "*"
          to: "leads_lustro"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cadencia_concluir_passo: { Args: { p_lead_id: string }; Returns: Json }
      cadencia_finalizar_acompanhamento: {
        Args: { p_lead_id: string }
        Returns: undefined
      }
      cadencia_iniciar: {
        Args: { p_cadencia_id?: string; p_lead_id: string }
        Returns: Json
      }
      cadencia_marcar_respondeu: {
        Args: { p_lead_id: string }
        Returns: undefined
      }
      cadencia_mover_etapa: {
        Args: {
          p_de: string[]
          p_lead: Omit<
            Database["public"]["Tables"]["leads_lustro"]["Row"],
            Database["public"]["Tables"]["leads_lustro"]["ComputedFields"]
          >
          p_para: string
        }
        Returns: undefined
      }
      cadencia_passo_atual: { Args: { p_lead_id: string }; Returns: Json }
      cadencia_passo_inicial: {
        Args: {
          p_cadencia_id: string
          p_primeira_ligacao: string
          p_recebido: string
        }
        Returns: number
      }
      cadencia_pausar: { Args: { p_lead_id: string }; Returns: undefined }
      cadencia_registrar_ligacao: {
        Args: { p_atendeu: boolean; p_descricao?: string; p_lead_id: string }
        Returns: Json
      }
      cadencia_renderizar: {
        Args: {
          p_empresa: string
          p_nome: string
          p_segmento: string
          p_texto: string
        }
        Returns: string
      }
      cadencia_retomar: { Args: { p_lead_id: string }; Returns: Json }
      calcular_pontuacao_lustro: {
        Args: {
          p_disposicao: string
          p_faturamento: string
          p_ja_investe?: string
          p_segmento?: string
        }
        Returns: {
          categoria: string
          pontos: number
          qualificado: boolean
        }[]
      }
      confirmar_reuniao_lustro: {
        Args: { p_reuniao_id: string }
        Returns: undefined
      }
      criar_funil_lustro: { Args: { p_nome: string }; Returns: string }
      gg_cadastrar_cliente: { Args: { p_dados: Json }; Returns: string }
      gg_eh_admin: { Args: { _user?: string }; Returns: boolean }
      gg_eh_membro: { Args: Record<PropertyKey, never>; Returns: boolean }
      gg_janela_comercial: { Args: { p: string }; Returns: string }
      gg_no_escopo: { Args: { _org: string }; Returns: boolean }
      gg_receber_respondi: {
        Args: { p_evento_id?: string; p_lead: Json }
        Returns: {
          criado: boolean
          lead_id: string
        }[]
      }
      gg_segmento_turismo: { Args: { p_segmento: string }; Returns: boolean }
      gg_telefone_whatsapp: { Args: { p_telefone: string }; Returns: string }
      gg_tem_acesso: { Args: { _org: string }; Returns: boolean }
      mover_lead_etapa: {
        Args: {
          p_etapa_chave: string
          p_lead_id: string
          p_motivo?: string
          p_proximo_contato?: string
        }
        Returns: Json
      }
      mover_leads_etapa: {
        Args: {
          p_etapa_chave: string
          p_lead_ids: string[]
          p_motivo?: string
          p_proximo_contato?: string
        }
        Returns: number
      }
      passagem_de_bastao_lustro: {
        Args: {
          p_briefing: string
          p_inicio: string
          p_lead_id: string
          p_meses: number
          p_plano: string
          p_responsavel: string
          p_valor_fechado: number
          p_valor_mensal: number
        }
        Returns: string
      }
      registrar_followup_lustro: {
        Args: {
          p_data: string
          p_etapa_id: string
          p_lead_id: string
          p_notas?: string
        }
        Returns: undefined
      }
      salvar_qualificacao_lustro: {
        Args: { p_bant: Json; p_lead_id: string; p_resumo?: string }
        Returns: Json
      }
    }
    Enums: {
      gg_papel: "gestor" | "comercial" | "operacional"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      gg_papel: ["gestor", "comercial", "operacional"],
    },
  },
} as const
