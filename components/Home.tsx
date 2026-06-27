"use client";

import { Plan, TYPES } from "@/lib/types";
import { daysInRange } from "@/lib/dates";
import { format } from "date-fns";

function rangeLabel(plan: Plan) {
  const days = daysInRange(plan.startDate, plan.endDate, plan.includeWeekends);
  if (days.length === 0) return "No dates set";
  return `${format(days[0], "MMM d")} – ${format(days[days.length - 1], "MMM d, yyyy")}`;
}

function stats(plan: Plan) {
  const days = daysInRange(plan.startDate, plan.endDate, plan.includeWeekends).length;
  const counts: Record<string, number> = {};
  let items = 0;
  for (const arr of Object.values(plan.items)) {
    for (const it of arr) {
      counts[it.type] = (counts[it.type] || 0) + 1;
      items++;
    }
  }
  return { days, items, counts };
}

const iconProps = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type Props = {
  plans: Plan[];
  onOpen: (id: string) => void;
  onView: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
};

export default function Home({ plans, onOpen, onView, onDuplicate, onDelete }: Props) {
  return (
    <section>
      <h2 className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.16em] text-stone-400">
        Your content plans
      </h2>

      {plans.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/40 px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex gap-1.5">
            {TYPES.map((t) => (
              <span key={t.id} className={`h-2 w-2 rounded-full ${t.dot} opacity-60`} />
            ))}
          </div>
          <p className="text-sm font-medium text-stone-500">No contents created yet</p>
          <p className="mt-1 text-xs text-stone-400">Start your first plan below.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {plans.map((plan) => {
            const { days, items, counts } = stats(plan);
            return (
              <article
                key={plan.id}
                className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04),0_12px_28px_-18px_rgba(28,25,23,0.16)] transition hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(28,25,23,0.05),0_20px_40px_-20px_rgba(28,25,23,0.28)]"
              >
                <button onClick={() => onOpen(plan.id)} className="block w-full p-5 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display truncate text-base font-semibold text-stone-900">
                        {plan.title || "Untitled plan"}
                      </h3>
                      <p className="mt-0.5 truncate text-sm text-stone-500">{rangeLabel(plan)}</p>
                    </div>
                    <span className="mt-1 shrink-0 text-stone-300">
                      <svg {...iconProps}><path d="m9 18 6-6-6-6" /></svg>
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-stone-400">
                    {days} {days === 1 ? "day" : "days"} · {items} {items === 1 ? "item" : "items"}
                  </p>

                  {items > 0 ? (
                    <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-stone-100">
                      {TYPES.map((t) =>
                        counts[t.id] ? (
                          <span key={t.id} className={t.solid} style={{ flex: counts[t.id] }} />
                        ) : null
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 h-1.5 rounded-full bg-stone-100" />
                  )}
                </button>

                <div className="flex items-center gap-1 border-t border-stone-100 px-3 py-2">
                  <Action label="View" onClick={() => onView(plan.id)}>
                    <svg {...iconProps}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                  </Action>
                  <Action label="Duplicate" onClick={() => onDuplicate(plan.id)}>
                    <svg {...iconProps}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>
                  </Action>
                  <Action label="Delete" danger onClick={() => onDelete(plan.id)}>
                    <svg {...iconProps}><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
                  </Action>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Action({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
        danger ? "text-stone-400 hover:bg-red-50 hover:text-red-600" : "text-stone-500 hover:bg-stone-100 hover:text-stone-900"
      }`}
    >
      {children}
      {label}
    </button>
  );
}