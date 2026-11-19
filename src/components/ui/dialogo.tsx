

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Dialogo({
  aberto,
  aoFechar,
  titulo,
  descricao,
  largura = 420,
  children,
  rodape,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  largura?: number;
  children: React.ReactNode;
  rodape?: React.ReactNode;
}) {
  return (
    <Dialog.Root open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px]" />
        <Dialog.Content
          style={{ maxWidth: largura }}
          className={cn(
            "anim-fade fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2",
            "rounded-[8px] border border-line bg-bg-card shadow-[0_28px_70px_rgba(0,0,0,0.65)]",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-[16px] font-medium">
                {titulo}
              </Dialog.Title>
              {descricao ? (
                <Dialog.Description className="mt-1 text-[12px] leading-relaxed text-muted">
                  {descricao}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close
              aria-label="Fechar"
              className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-[5px] text-dim transition-colors duration-150 hover:bg-bg-soft hover:text-text"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <div className="rolagem-fina max-h-[70vh] overflow-y-auto px-5 py-4">
            {children}
          </div>

          {rodape ? (
            <div className="flex items-center justify-end gap-2 border-t border-line-soft px-5 py-3.5">
              {rodape}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
