import type { Hit } from "./search-engine";

export const defaults = { q: "", state: "", status: "", sort: "", page: 1 };
export type Selection = typeof defaults;
export const sorts = ["name", "descending", "newest", "oldest"];

export function filterHits(hits: Hit[], state: string, status: string) {
  return hits.filter(
    ({ company: c }) =>
      (!state || state === c.state) && (!status || status === c.status),
  );
}
export function displayOrder(hits: Hit[], sort: string) {
  if (!sorts.includes(sort)) return hits;
  return [...hits].sort(({ company: a }, { company: b }) => {
    const order =
      sort === "name" || sort === "descending"
        ? a.name.localeCompare(b.name)
        : a.incorporated.localeCompare(b.incorporated);
    return (
      (sort === "descending" || sort === "newest" ? -order : order) ||
      a.company_number.localeCompare(b.company_number)
    );
  });
}
export function paginate(hits: Hit[], requested: number) {
  const size = 10;
  const pages = Math.max(1, Math.ceil(hits.length / size));
  const page = Number.isSafeInteger(requested)
    ? Math.min(pages, Math.max(1, requested))
    : 1;
  return { page, pages, items: hits.slice((page - 1) * size, page * size) };
}
