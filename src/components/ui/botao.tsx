

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const variantes = cva(
  "inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        primario: "bg-red text-white hover:bg-[#c9181d]",
        secundario:
          "border border-line bg-bg-soft text-text hover:border-line-forte hover:bg-bg-card",
        fantasma: "text-muted hover:bg-bg-soft hover:text-text",
        perigo:
          "border border-[color-mix(in_oklab,var(--red)_calc(0.35*100%),transparent)] bg-[color-mix(in_oklab,var(--red)_calc(0.08*100%),transparent)] text-red hover:bg-[color-mix(in_oklab,var(--red)_calc(0.16*100%),transparent)]",
        sucesso:
          "border border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.08)] text-ok hover:bg-[rgba(34,197,94,0.16)]",
      },
      tamanho: {
        sm: "h-8 px-3 text-[12px] [&_svg]:size-3.5",
        md: "h-9 px-4 text-[13px] [&_svg]:size-4",
        lg: "h-10 px-5 text-[14px] [&_svg]:size-4",
        icone: "size-8 [&_svg]:size-4",
        iconeSm: "size-6 rounded-[5px] [&_svg]:size-3.5",
      },
    },
    defaultVariants: { variante: "secundario", tamanho: "md" },
  },
);

export interface BotaoProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof variantes> {
  asChild?: boolean;
}

export const Botao = React.forwardRef<HTMLButtonElement, BotaoProps>(
  ({ className, variante, tamanho, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(variantes({ variante, tamanho }), className)}
        {...props}
      />
    );
  },
);
Botao.displayName = "Botao";
