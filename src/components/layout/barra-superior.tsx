

import { Suspense, useState } from "react";
import { usePathname, useRouter } from "@/lib/navegar";
import * as Popover from "@radix-ui/react-popover";
import { LogOut } from "lucide-react";
import { Avisos } from "@/components/layout/avisos";
import { tituloDaRota } from "@/lib/navegacao";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SeletorPeriodo } from "@/components/layout/seletor-periodo";

export function BarraSuperior({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [saindo, setSaindo] = useState(false);
  const titulo = tituloDaRota(pathname);

  async function sair() {
    setSaindo(true);
    await supabaseBrowser().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const apelido = email.split("@")[0] ?? "usuário";
  const inicial = apelido.slice(0, 1).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-line bg-bg/85 px-3 backdrop-blur md:px-6">
      <h1 className="font-display truncate text-[18px] font-medium max-md:hidden">{titulo}</h1>

      <div className="flex shrink-0 items-center gap-2">
        <Suspense
          fallback={
            <span className="h-8 w-[150px] rounded-[6px] border border-line bg-bg-soft" />
          }
        >
          <SeletorPeriodo />
        </Suspense>

        <Avisos />

        <Popover.Root>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-line bg-bg-soft pr-2.5 pl-1.5 text-[12px] text-muted transition-colors duration-150 hover:border-line-forte hover:text-text"
            >
              <span className="inline-flex size-5 items-center justify-center rounded-[4px] bg-[color-mix(in_oklab,var(--red)_calc(0.14*100%),transparent)] text-[11px] font-bold text-red">
                {inicial}
              </span>
              <span className="max-w-[130px] truncate max-sm:hidden">{apelido}</span>
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={6}
              className="z-50 w-[230px] rounded-[8px] border border-line bg-bg-card p-3 shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
            >
              <p className="label-secao mb-1">Conectado como</p>
              <p className="mb-3 truncate text-[12px] text-text">{email}</p>
              <button
                type="button"
                onClick={sair}
                disabled={saindo}
                className="flex w-full items-center gap-2 rounded-[6px] border border-[color-mix(in_oklab,var(--red)_calc(0.35*100%),transparent)] bg-[color-mix(in_oklab,var(--red)_calc(0.08*100%),transparent)] px-2.5 py-1.5 text-[12px] font-semibold text-red transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--red)_calc(0.16*100%),transparent)] disabled:opacity-40"
              >
                <LogOut className="size-3.5" />
                {saindo ? "Saindo" : "Sair"}
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}
