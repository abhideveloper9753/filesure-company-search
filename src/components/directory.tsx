"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  CircleDot,
  SlidersHorizontal,
  X,
  SearchX,
} from "lucide-react";
import {
  displayOrder,
  filterHits,
  paginate,
  sorts,
  defaults,
  type Selection,
} from "@/lib/directory";
import type { Company } from "@/types/company";
import { CompanyInfo, Sheet } from "./company";
import SearchBox from "./search";

import { indexCompanies, queryError, search, limit } from "@/lib/search-engine";

function sync(next: Selection, replace: boolean) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) {
    if (v && v !== 1 && !(k === "q" && String(v).length > limit))
      params.set(k, String(v));
  }
  const url = location.pathname + (params.size ? "?" + params : "");
  if (url !== location.pathname + location.search)
    history[replace ? "replaceState" : "pushState"](history.state, "", url);
}
type Filters = Pick<Selection, "state" | "status">;
type Options = { state: string[]; status: string[] };

function Fields({
  options,
  values,
  update,
}: {
  options: Options;
  values: Filters;
  update: (v: Filters) => void;
}) {
  return (["state", "status"] as const).map((k) => (
    <label className="select" key={k}>
      {k === "state" ? <MapPin /> : <CircleDot />}
      <select
        aria-label={k === "state" ? "State" : "Status"}
        value={values[k]}
        onChange={(e) => update({ ...values, [k]: e.target.value })}
      >
        <option value="">
          {k === "state" ? "All states" : "All statuses"}
        </option>
        {options[k].map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown />
    </label>
  ));
}

export default function Directory({
  companies,
}: {
  companies: readonly Company[];
}) {
  const index = useMemo(() => indexCompanies(companies), [companies]);
  const options = useMemo(
    () => ({
      state: [...new Set(companies.map((c) => c.state))].sort(),
      status: [...new Set(companies.map((c) => c.status))].sort(),
    }),
    [companies],
  );
  const [selection, set] = useState(defaults);
  const [company, open] = useState<Company | null>(null);
  const [draft, edit] = useState<Filters | null>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const { q, state, status, sort } = selection;
  const editing = useRef(false);
  const ranked = useMemo(() => search(index, q), [index, q]);
  const matches = useMemo(
    () => filterHits(ranked, state, status),
    [ranked, state, status],
  );
  const suggestions = useMemo(
    () => matches.slice(0, 5).map((hit) => hit.company),
    [matches],
  );
  const ordered = useMemo(() => displayOrder(matches, sort), [matches, sort]);
  const { page, pages, items } = paginate(ordered, selection.page);
  const excluded = ranked.length > 0 && !matches.length;
  const count = Number(!!state) + Number(!!status);
  const error = queryError(q);
  useEffect(() => {
    function restore() {
      const p = new URLSearchParams(location.search);
      const valid = (key: string, list: string[]) =>
        list.find((v) => v === p.get(key)) ?? "";
      const restored = {
        q: p.get("q") ?? "",
        state: valid("state", options.state),
        status: valid("status", options.status),
        sort: valid("sort", sorts),
        page: Math.max(1, Math.floor(Number(p.get("page"))) || 1),
      };
      editing.current = false;
      set(restored);
      sync(restored, true);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [options]);
  // Correct a stale shared page using the already filtered results.
  useEffect(() => {
    if (selection.page !== page) sync({ ...selection, page }, true);
  }, [selection, page]);
  function update(patch: Partial<Omit<Selection, "page">>) {
    commit({ ...selection, ...patch, page: 1 });
  }
  function commit(next: Selection, typing = false) {
    set(next);
    sync(next, typing && editing.current);
    editing.current = typing;
  }
  function focusResults() {
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true });
      results.current?.scrollIntoView({ block: "nearest" });
    });
  }
  function go(page: number) {
    commit({ ...selection, page });
    focusResults();
  }
  return (
    <main>
      <SearchBox
        value={q}
        change={(q) => commit({ ...selection, q, page: 1 }, !!q)}
        matches={suggestions}
        error={error}
        submit={() => {
          editing.current = false;
          focusResults();
        }}
      />
      <section className="wrap results" aria-label="Company directory">
        <div className="toolbar">
          <h2 ref={results} tabIndex={-1} aria-live="polite">
            {q.trim() || count ? "Search results" : "All companies"}{" "}
            <span>{matches.length}</span>
          </h2>
          <div className="tools">
            <div className="desktop">
              <Fields
                options={options}
                values={{ state, status }}
                update={update}
              />
            </div>
            <button
              className="mobile select"
              onClick={() => edit({ state, status })}
            >
              <SlidersHorizontal />
              Filters {count || ""}
            </button>
            <label className="select">
              <ArrowUpDown />
              <select
                aria-label="Sort companies"
                value={sort}
                onChange={(e) => update({ sort: e.target.value })}
              >
                <option value="">
                  {q.trim() ? "Relevance" : "Default order"}
                </option>
                <option value="name">Name A–Z</option>
                <option value="descending">Name Z–A</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <ChevronDown />
            </label>
          </div>
        </div>
        {!!count && (
          <div className="chips">
            {(["state", "status"] as const).map(
              (k) =>
                selection[k] && (
                  <button
                    key={k}
                    onClick={() => update({ [k]: "" })}
                    aria-label={"Remove " + selection[k]}
                  >
                    {selection[k]}
                    <X size={15} />
                  </button>
                ),
            )}
            <button onClick={() => update({ state: "", status: "" })}>
              Reset filters
            </button>
          </div>
        )}
        {!matches.length && (
          <div className="empty">
            <SearchX />
            <h3>
              {error
                ? "Check your search"
                : excluded
                  ? "No matches within these filters"
                  : "No companies found"}
            </h3>
            <p>
              {error ||
                (excluded
                  ? "Matching companies exist outside the selected state or status. Remove a filter to see them."
                  : "Check your spelling, shorten the name or remove filters. You can also try a previous name or registration number.")}
            </p>
            <button
              className="primary"
              onClick={() =>
                update(excluded ? { state: "", status: "" } : { q: "" })
              }
            >
              {excluded ? "Remove all filters" : "Clear query"}
            </button>
          </div>
        )}
        {items.map((hit) => (
          <CompanyInfo
            key={hit.company.company_number}
            hit={hit}
            company={hit.company}
            open={() => open(hit.company)}
          />
        ))}
        {pages > 1 && (
          <nav aria-label="Results pages">
            <button disabled={page === 1} onClick={() => go(page - 1)}>
              <ChevronLeft />
              Previous
            </button>
            <span aria-live="polite">
              Page {page} of {pages}
            </span>
            <button disabled={page === pages} onClick={() => go(page + 1)}>
              Next
              <ChevronRight />
            </button>
          </nav>
        )}
      </section>
      {company && (
        <Sheet title="Company details" close={() => open(null)}>
          <CompanyInfo company={company} />
        </Sheet>
      )}
      {draft && (
        <Sheet title="Filters" close={() => edit(null)}>
          <Fields options={options} values={draft} update={edit} />
          <div className="row">
            <button onClick={() => edit({ state: "", status: "" })}>
              Reset filters
            </button>
            <button
              className="primary"
              onClick={() => {
                update(draft);
                edit(null);
              }}
            >
              Apply filters
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
