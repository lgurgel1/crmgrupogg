/**
 * Pequena camada de compatibilidade com a API de navegacao que o CRM usava
 * (Link com href, useRouter, usePathname, useSearchParams), por cima do TanStack Router.
 */
import { forwardRef, useMemo, type AnchorHTMLAttributes } from "react";
import {
  Link as TsLink,
  useLocation,
  useNavigate,
  useRouter as useTsRouter,
} from "@tanstack/react-router";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  prefetch?: boolean;
  scroll?: boolean;
  replace?: boolean;
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, prefetch: _p, scroll: _s, replace, ...rest },
  ref,
) {
  return <TsLink ref={ref} to={href as never} replace={replace} {...rest} />;
});

export function usePathname() {
  return useLocation({ select: (l) => l.pathname });
}

export function useSearchParams() {
  const str = useLocation({ select: (l) => l.searchStr });
  return useMemo(() => new URLSearchParams(str), [str]);
}

export function useRouter() {
  const navigate = useNavigate();
  const router = useTsRouter();
  return useMemo(
    () => ({
      push: (href: string, _o?: { scroll?: boolean }) => navigate({ href }),
      replace: (href: string, _o?: { scroll?: boolean }) => navigate({ href, replace: true }),
      refresh: () => router.invalidate(),
      back: () => router.history.back(),
    }),
    [navigate, router],
  );
}
