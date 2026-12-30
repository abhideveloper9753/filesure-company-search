import type { Company } from "../types/company";

export function normalizeName(value: string): string {
  return value.normalize("NFKC").toLowerCase()
    .replace(/['’]/gu, "")
    .replace(/&/gu, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\bpvt(?= (?:ltd|limited)$)/u, "private")
    .replace(/\bltd$/u, "limited");
}

export function normalizeNumber(value: string): string {
  return value.toUpperCase().replace(/[\s-]+/gu, "");
}

export function searchKeys(company: Company) {
  return {
    company_number: normalizeNumber(company.company_number),
    name: normalizeName(company.name),
    old_name: company.old_name ? normalizeName(company.old_name) : null,
  };
}
