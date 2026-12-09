import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...entradas: ClassValue[]) {
  return twMerge(clsx(entradas));
}

const MOEDA = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const MOEDA_CENTAVOS = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

export function formatarMoeda(valor: number | null | undefined, centavos = false) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "";
  return centavos ? MOEDA_CENTAVOS.format(valor) : MOEDA.format(valor);
}

/** Aceita "1.200,50", "1200.5" e "R$ 1.200" e devolve numero ou null. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.-]/g, "").trim();
  if (!limpo) return null;
  const normalizado =
    limpo.includes(",") && limpo.lastIndexOf(",") > limpo.lastIndexOf(".")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo.replace(/,/g, "");
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

/** Deixa so os digitos e prefixa 55 quando o numero vier sem DDI. */
export function normalizarTelefone(telefone: string | null | undefined) {
  if (!telefone) return "";
  const digitos = telefone.replace(/\D/g, "");
  if (!digitos) return "";
  // O sinal + indica DDI explícito: nunca transforme um número internacional em brasileiro.
  if (digitos.length <= 11 && !telefone.trim().startsWith("+")) return "55" + digitos;
  return digitos;
}

export function formatarTelefone(telefone: string | null | undefined) {
  if (!telefone) return "";
  const d = telefone.replace(/\D/g, "").replace(/^55/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return telefone;
}

export function linkWhatsApp(telefone: string | null | undefined) {
  const n = normalizarTelefone(telefone);
  return n ? `https://wa.me/${n}` : null;
}

export function arrobaInstagram(instagram: string | null | undefined) {
  if (!instagram) return "";
  const limpo = instagram
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/+$/, "")
    .replace(/^@/, "");
  return limpo ? "@" + limpo : "";
}

export function linkInstagram(instagram: string | null | undefined) {
  const arroba = arrobaInstagram(instagram);
  return arroba ? `https://instagram.com/${arroba.slice(1)}` : null;
}

export function iniciais(nome: string) {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Remove acento e caixa, para busca e comparacao tolerante. */
export function chaveBusca(texto: string | null | undefined) {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function aguardar(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
