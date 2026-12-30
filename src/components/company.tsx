import {
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  IndianRupee,
  MapPin,
  X,
} from "lucide-react";
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Company } from "@/types/company";

import type { Hit } from "@/lib/search-engine";

// Only mark literal fragments. Normalized offsets need not match the display text.
function highlight(text: string, field: Hit["field"], hit?: Hit) {
  if (!hit?.terms?.length || hit.field !== field) return text;
  const literal = hit.terms.filter((t) => /^[a-z0-9 ]+$/i.test(t));
  if (!literal.length) return text;
  return text
    .split(new RegExp("(" + literal.join("|") + ")", "ig"))
    .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function Sheet({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    const dialog = ref.current!;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row">
          <h2 id="sheet-title">{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}

function NumberLine({ id, hit }: { id: string; hit?: Hit }) {
  const [feedback, set] = useState("");
  useEffect(() => {
    if (feedback) {
      const t = setTimeout(() => set(""), 2500);
      return () => clearTimeout(t);
    }
  }, [feedback]);
  return (
    <div className="number">
      <code>{highlight(id, "company_number", hit)}</code>
      <button
        aria-label="Copy registration number"
        title="Copy registration number"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(id);
            set("Copied");
          } catch {
            set("Copy failed. Select the number to copy it manually.");
          }
        }}
      >
        {feedback === "Copied" ? <Check size={16} /> : <Copy size={15} />}
      </button>
      <span role="status">{feedback}</span>
    </div>
  );
}

export function CompanyInfo({
  company: c,
  open,
  hit,
}: {
  company: Company;
  open?: () => void;
  hit?: Hit;
}) {
  return (
    <article>
      <div className="building">
        <Building2 size={23} />
      </div>
      <div className="info">
        <div className="identity">
          <h3>{highlight(c.name, "name", hit)}</h3>
          <span className="badge" data-status={c.status}>
            {c.status}
          </span>
        </div>
        {hit?.reason && <small>{hit.reason}</small>}
        {!open && <small>Registration number</small>}
        <NumberLine hit={hit} id={c.company_number} />
        {c.old_name && (
          <p className="former">
            Formerly {highlight(c.old_name, "old_name", hit)}
          </p>
        )}
        <dl>
          <div>
            <dt>
              <MapPin />
              Registered state
            </dt>
            <dd>{c.state}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays />
              Incorporated
            </dt>
            <dd>{date.format(new Date(c.incorporated))}</dd>
          </div>
          <div>
            <dt>
              <IndianRupee />
              Paid-up capital
            </dt>
            <dd>{money.format(c.paid_up_capital_inr)}</dd>
          </div>
        </dl>
      </div>
      {open && (
        <button className="details" onClick={open}>
          View details <ChevronRight size={16} />
        </button>
      )}
    </article>
  );
}
