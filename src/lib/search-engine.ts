import Fuse from "fuse.js";
import type { Company } from "../types/company";
import { normalizeName, normalizeNumber, searchKeys } from "./normalize";

const reasons = {
  registration: "Exact registration number",
  current: "Exact company name",
  previous: "Exact previous company name",
  fragment: "Partial registration number",
  prefix: "Company name prefix",
  aliasPrefix: "Previous company name prefix",
  partial: "Partial company name",
  aliasPartial: "Partial previous company name",
  similar: "Similar company name",
  aliasSimilar: "Similar previous company name",
  approximate: "Approximate registration number",
};
type Kind = keyof typeof reasons;
const priority = Object.keys(reasons) as Kind[];
type Field = "name" | "old_name" | "company_number";
export type Hit = {
  company: Company;
  kind?: Kind;
  reason?: string;
  field?: Field;
  terms?: string[];
  cost: number;
};
export const limit = 120;
export function queryError(q: string) {
  if (q.length > limit && q.trim()) return "Keep your search to 120 characters or fewer.";
  if (q.trim() && !/[\p{L}\p{N}]/u.test(q))
    return "Enter a name or registration number using letters or digits.";
  return "";
}

function hit(
  company: Company,
  kind: Kind,
  field: Field,
  terms: string[] = [],
  cost = 0,
): Hit {
  return { company, kind, field, terms, cost, reason: reasons[kind] };
}

function compare(a: Hit, b: Hit) {
  return (
    priority.indexOf(a.kind!) - priority.indexOf(b.kind!) ||
    a.cost - b.cost ||
    a.company.company_number.localeCompare(b.company.company_number)
  );
}

// Exactly one insertion, deletion, substitution or adjacent swap.
function oneEdit(a: string, b: string): boolean {
  if (a.length > b.length) return oneEdit(b, a);
  if (b.length - a.length > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}

const legal = new Set(["private", "limited", "pvt", "ltd"]);
function words(name: string) {
  return name.split(" ").filter((w) => w && !legal.has(w));
}
function fieldIndex(name: string) {
  return { name, words: words(name) };
}

export function indexCompanies(companies: readonly Company[]) {
  const rows = companies.map((company) => {
    const k = searchKeys(company);
    return {
      company,
      id: k.company_number,
      current: fieldIndex(k.name),
      previous: k.old_name ? fieldIndex(k.old_name) : null,
    };
  });
  const vocabulary = [
    ...new Set(
      rows.flatMap((r) => [...r.current.words, ...(r.previous?.words ?? [])]),
    ),
  ];
  const fuse = new Fuse(vocabulary, {
    threshold: 0.4,
    ignoreLocation: true,
    ignoreFieldNorm: true,
    includeScore: true,
  });
  return { rows, fuse };
}
type Index = ReturnType<typeof indexCompanies>;

function numbers({ rows }: Index, id: string): Hit[] {
  if (!/^[A-Z0-9]+$/.test(id) || id.length > 22) return [];
  const exact = rows.find((r) => r.id === id);
  if (exact)
    return [hit(exact.company, "registration", "company_number", [id])];
  const partial = rows.filter((r) => r.id.includes(id));
  if (partial.length)
    return partial
      .map((r) =>
        hit(r.company, "fragment", "company_number", [id], r.id.indexOf(id)),
      )
      .sort(compare);
  if (id.length < 20) return [];
  const near = rows.filter((r) => oneEdit(id, r.id));
  return near.length === 1
    ? [hit(near[0].company, "approximate", "company_number")]
    : [];
}

function alternatives(fuse: Index["fuse"], word: string) {
  const candidates = new Map<string, number>();
  if (word.length >= 5 && word.length <= 32) {
    for (const { item, score } of fuse.search(word)) {
      if (oneEdit(word, item)) candidates.set(item, score ?? 1);
    }
  }
  return candidates;
}

// A short typo must retain the initial and match a leading word, never an
// arbitrary interior fragment. Three letters are too little to drop another.
function nearPrefix(q: string, name: string) {
  if (q[0] !== name[0]) return false;
  const word = name.split(" ", 1)[0];
  for (let n = Math.max(3, q.length - 1); n <= q.length + 1; n++) {
    if (word.length >= n && oneEdit(q, word.slice(0, n))) return true;
  }
  return false;
}

export function search(index: Index, query: string): Hit[] {
  if (queryError(query)) return [];
  if (!query.trim())
    return index.rows.map(({ company }) => ({ company, cost: 0 }));
  const normalized = query.normalize("NFKC");
  if (/\d/.test(normalized)) return numbers(index, normalizeNumber(normalized));
  const q = normalizeName(query);
  const tokens = words(q);
  if (!tokens.length || tokens.length > 4) return [];
  const variants = tokens.map((t) => alternatives(index.fuse, t));
  const full = q.endsWith(" limited");
  const hits: Hit[] = [];
  for (const row of index.rows) {
    function match(
      field: "name" | "old_name",
      data: ReturnType<typeof fieldIndex> | null,
    ) {
      if (!data) return;
      const old = field === "old_name";
      const { company } = row;
      if (data.name === q) {
        const literal =
          company[field]?.toLowerCase() === query.trim().toLowerCase();
        return hit(
          company,
          old ? "previous" : "current",
          field,
          [q],
          literal ? 0 : 1,
        );
      }
      // A complete legal name must preserve the legal form and any India qualifier.
      if (
        full &&
        (data.name.endsWith(" private limited") !==
          q.endsWith(" private limited") ||
          (tokens.length >= 2 &&
            data.words.includes("india") !== tokens.includes("india")))
      )
        return;
      if (q.endsWith(" private") && !data.name.includes(" private ")) return;
      if (data.name.startsWith(q))
        return hit(company, old ? "aliasPrefix" : "prefix", field, [q]);
      if (q.length < 3) return;
      if (
        data.name.includes(q) &&
        tokens.some((t) => data.words.some((w) => w.includes(t)))
      )
        return hit(company, old ? "aliasPartial" : "partial", field, [q]);
      const remaining = [...data.words];
      let cost = 0;
      for (const [i, t] of tokens.entries()) {
        let j = remaining.findIndex((w) =>
          t.length < 3 ? w.startsWith(t) : w.includes(t),
        );
        if (j < 0) {
          j = remaining.findIndex((w) => variants[i].has(w));
          if (j < 0) return;
          cost += variants[i].get(remaining[j])!;
        }
        remaining.splice(j, 1);
      }
      if (cost)
        return hit(company, old ? "aliasSimilar" : "similar", field, [], cost);
      return hit(company, old ? "aliasPartial" : "partial", field, tokens, 1);
    }
    const current = match("name", row.current);
    const previous = match("old_name", row.previous);
    const best =
      current && previous
        ? compare(current, previous) <= 0
          ? current
          : previous
        : (current ?? previous);
    if (best) hits.push(best);
  }
  // Keep literal results uncontaminated by speculative short completions.
  if (!hits.length && /^[a-z]{3,4}$/.test(q)) {
    for (const { company, current, previous } of index.rows) {
      if (nearPrefix(q, current.name))
        hits.push(hit(company, "similar", "name"));
      else if (previous && nearPrefix(q, previous.name))
        hits.push(hit(company, "aliasSimilar", "old_name"));
    }
  }
  return hits.sort(compare);
}
