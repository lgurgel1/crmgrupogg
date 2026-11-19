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
    <div className={cn(semPadding ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-[1800px] px-8 py-8 max-md:px-4 max-md:py-5", className)}>
      {children}
    </div>
  );
}
