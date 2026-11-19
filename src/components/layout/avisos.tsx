
import { useEffect, useState } from "react";
import { Link } from "@/lib/navegar";
import * as Popover from "@radix-ui/react-popover";
import { Bell } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, horaBr } from "@/lib/operacao";
export function Avisos() {
  const [aberto,setAberto]=useState(false);
  const [avisos,setAvisos]=useState<{id:string;texto:string;href:string}[]>([]);
  const [erro,setErro]=useState(false),[carregando,setCarregando]=useState(false);
  useEffect(()=>{
    if(!aberto)return;
    let ativo=true; const db=supabaseBrowser();
    async function carregar(){
      const agora=new Date(),amanha=new Date(agora.getTime()+86400000),ontem=new Date(agora.getTime()-86400000);
      const [leads,reunioes]=await Promise.all([
        db.from("leads_lustro").select("id,nome").gte("recebido_em",ontem.toISOString()).order("recebido_em",{ascending:false}).limit(5),
        db.from("reunioes_lustro").select("id,lead_id,titulo,inicio").eq("status","agendada").gte("inicio",agora.toISOString()).lte("inicio",amanha.toISOString()).order("inicio").limit(5)
      ]);
      if(!ativo)return;
      setErro(Boolean(leads.error||reunioes.error));
      setAvisos([...(reunioes.data??[]).map(r=>({id:r.id,texto:`${r.titulo}: ${dataBr(r.inicio)} às ${horaBr(r.inicio)}`,href:r.lead_id?`/crm?lead=${r.lead_id}`:"/agenda"})),...(leads.data??[]).map(l=>({id:l.id,texto:`Novo lead: ${l.nome}`,href:`/crm?lead=${l.id}`}))]);
      setCarregando(false);
    }
    void carregar();
    return ()=>{ativo=false;};
  },[aberto]);
  return <Popover.Root open={aberto} onOpenChange={v=>{setAberto(v);if(v)setCarregando(true);}}><Popover.Trigger asChild><button type="button" aria-label="Notificações" className="inline-flex size-8 items-center justify-center rounded-md border border-line bg-bg-soft text-muted hover:text-text"><Bell className="size-4"/></button></Popover.Trigger><Popover.Portal><Popover.Content align="end" sideOffset={6} className="z-50 w-[min(320px,calc(100vw-2rem))] rounded-lg border border-line bg-bg-card p-4 shadow-xl"><p className="label-secao mb-3">Reuniões próximas e leads recentes</p>{carregando?<p className="text-xs text-muted">Carregando avisos...</p>:erro?<p className="text-xs text-muted">Não foi possível consultar os avisos. Abra novamente para tentar.</p>:avisos.length?avisos.map(a=><Link key={a.id} href={a.href} onClick={()=>setAberto(false)} className="block border-b border-line-soft py-3 text-xs text-muted hover:text-text">{a.texto}</Link>):<p className="text-xs text-muted">Nenhuma reunião nas próximas 24 horas ou lead recebido nas últimas 24 horas.</p>}</Popover.Content></Popover.Portal></Popover.Root>;
}
