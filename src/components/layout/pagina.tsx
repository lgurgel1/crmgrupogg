import { cn } from "@/lib/utils";

export function Pagina({
  children,
  className,
  semPadding = false,
}: {
  children: React.ReactNode;
  className?: string;
  semPadding?: boolean;
}) {
  return (
    <div className={cn(semPadding ? "flex min-h-0 flex-1 flex-col" : "px-6 py-6", className)}>
      {children}
    </div>
  );
}
