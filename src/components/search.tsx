import { useRef, useState } from "react";
import { Search, X, History } from "lucide-react";
import type { Company } from "@/types/company";
import { queryError } from "@/lib/search-engine";
import Skyline from "./skyline";

export default function SearchBox({
  value,
  change,
  matches,
  error,
  submit,
}: {
  value: string;
  change: (s: string) => void;
  matches: Company[];
  error: string;
  submit: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [expanded, expand] = useState(false);
  const [active, select] = useState<string>();
  const [recent, remember] = useState<string[]>([]);
  const choices = value.trim()
    ? matches.map((c) => ({
        label: c.name,
        query: c.company_number,
        detail: [c.old_name, c.company_number].filter(Boolean).join(" · "),
      }))
    : recent.map((query) => ({ label: query, query, detail: "" }));
  const cursor = choices.findIndex((item) => item.query === active);
  function move(i: number) {
    select(choices[i]?.query);
  }
  function save(entries: string[]) {
    remember(entries);
    try {
      localStorage.setItem("filesure.recent", JSON.stringify(entries));
    } catch {
      /* Memory only */
    }
  }
  function loadRecent() {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("filesure.recent") ?? "null",
      );
      if (Array.isArray(stored))
        remember(
          stored
            .filter((v) => typeof v === "string" && v.trim() && !queryError(v))
            .slice(0, 4),
        );
    } catch {
      /* Private browsing or malformed data */
    }
  }
  const visible = expanded && choices.length > 0;
  function show(on: boolean) {
    expand(on);
    move(-1);
  }
  function run(q: string) {
    const term = q.trim();
    if (error) {
      input.current?.focus();
      return;
    }
    if (term)
      save(
        [
          term,
          ...recent.filter((s) => s.toLowerCase() !== term.toLowerCase()),
        ].slice(0, 4),
      );
    change(term);
    show(false);
    submit();
  }
  return (
    <div className="hero">
      <Skyline />
      <div className="wrap">
        <h1>
          Find the right company<span>.</span>
        </h1>
        <p>Search by company name, previous name or registration number.</p>
        <form
          role="search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) show(false);
          }}
          onSubmit={(e) => {
            e.preventDefault();
            run(value);
          }}
        >
          <Search className="glass" size={22} />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-label="Search companies"
            autoComplete="off"
            placeholder="Try Chandika Textiles"
            value={value}
            aria-expanded={visible}
            aria-controls="choices"
            aria-autocomplete="list"
            aria-invalid={!!error}
            aria-describedby={error ? "invalid" : undefined}
            aria-activedescendant={
              visible && cursor >= 0 ? "item" + cursor : undefined
            }
            onFocus={() => {
              loadRecent();
              show(true);
            }}
            onClick={() => show(true)}
            onChange={(e) => {
              change(e.target.value);
              show(true);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter" && visible && choices[cursor]) {
                e.preventDefault();
                run(choices[cursor].query);
                return;
              }
              if (e.key === "Escape" || e.key === "Tab") show(false);
              if (choices.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                expand(true);
                const next =
                  e.key === "ArrowDown"
                    ? (cursor + 1) % choices.length
                    : cursor <= 0
                      ? choices.length - 1
                      : cursor - 1;
                move(next);
                requestAnimationFrame(() =>
                  document
                    .getElementById("item" + next)
                    ?.scrollIntoView({ block: "nearest" }),
                );
              }
            }}
          />
          {value && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                change("");
                input.current?.focus();
                show(false);
              }}
            >
              <X size={19} />
            </button>
          )}
          {!value && recent.length > 0 && (
            <button
              type="button"
              title="Clear recent searches"
              aria-label="Clear recent searches"
              onClick={() => {
                save([]);
                show(false);
              }}
            >
              <X size={18} />
            </button>
          )}
          <button className="primary" aria-label="Search">
            <Search size={20} />
            <span>Search</span>
          </button>
          <ul
            role="listbox"
            aria-label={value ? "Company suggestions" : "Recent searches"}
            id="choices"
            hidden={!visible}
          >
            {choices.map((item, i) => (
              <li
                key={item.query}
                id={"item" + i}
                role="option"
                aria-selected={cursor === i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => run(item.query)}
              >
                {!item.detail && <History size={16} />}
                {item.label}
                <small>{item.detail}</small>
              </li>
            ))}
          </ul>
        </form>
        {error && (
          <p id="invalid" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
