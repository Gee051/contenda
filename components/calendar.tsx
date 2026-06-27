"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { Plan, Library, Item, TYPES } from "@/lib/types";
import { daysInRange } from "@/lib/dates";
import DayCard from "@/components/DayCard";
import Home from "@/components/Home";
import Preview from "@/components/Preview";

const STORAGE_KEY = "contenda-v2";
const LEGACY_KEY = "contenda-v1";

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-stone-400 focus:ring-4 focus:ring-stone-900/5";

function blankPlan(): Plan {
  return { id: crypto.randomUUID(), title: "", startDate: "", endDate: "", includeWeekends: false, logo: null, items: {}, updatedAt: Date.now() };
}

function initLibrary(): Library {
  if (typeof window === "undefined") return { plans: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Library;
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const old = JSON.parse(legacy);
      const id = crypto.randomUUID();
      return { plans: { [id]: { id, title: old.title || "", startDate: old.startDate || "", endDate: old.endDate || "", includeWeekends: true, logo: null, items: old.items || {}, updatedAt: Date.now() } } };
    }
  } catch {}
  return { plans: {} };
}

function rangeStatus(start: string, end: string, includeWeekends: boolean) {
  const both = !!start && !!end;
  const orderBad = both && parseISO(end) < parseISO(start);
  const days = daysInRange(start, end, includeWeekends);
  const noWeekdays = both && !orderBad && days.length === 0;
  return { valid: days.length > 0, orderBad, noWeekdays, count: days.length };
}

/* ---- shared bits ---- */

function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className={`font-display inline-flex items-center gap-2.5 font-bold tracking-tight text-stone-900 ${big ? "text-4xl sm:text-5xl" : "text-2xl"}`}>
      Contenda
      <span className={`flex ${big ? "gap-1.5" : "gap-[3px]"}`}>
        {TYPES.map((t) => (
          <span key={t.id} className={`rounded-full ${t.dot} ${big ? "h-2 w-2" : "h-1.5 w-1.5"}`} />
        ))}
      </span>
    </span>
  );
}

function TopBar({ right }: { right?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
        <Wordmark />
        {right}
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-stone-50">
      <div className="bg-grid absolute inset-0" />
      <div className="absolute -left-32 -top-24 h-[26rem] w-[26rem] rounded-full bg-blue-300/20 blur-[90px]" />
      <div className="absolute -right-28 top-1/3 h-[24rem] w-[24rem] rounded-full bg-red-300/15 blur-[90px]" />
      <div className="absolute -bottom-32 left-1/4 h-[26rem] w-[26rem] rounded-full bg-amber-300/20 blur-[90px]" />
      <div className="absolute -bottom-24 -right-24 h-[26rem] w-[26rem] rounded-full bg-emerald-300/20 blur-[90px]" />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-stone-50 via-stone-50/70 to-transparent" />
    </div>
  );
}

function WeekendToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5">
      <div>
        <span className="block text-sm font-medium text-stone-700">Include weekends</span>
        <span className="block text-xs text-stone-400">Off = Mon–Fri only</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-stone-900" : "bg-stone-300"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

function DateRangeFields({
  startDate,
  endDate,
  onChange,
}: {
  startDate: string;
  endDate: string;
  onChange: (patch: { startDate?: string; endDate?: string }) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-stone-700">Start</span>
        <input type="date" value={startDate} onChange={(e) => onChange({ startDate: e.target.value })} className={inputCls} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-stone-700">End</span>
        <input type="date" value={endDate} min={startDate || undefined} onChange={(e) => onChange({ endDate: e.target.value })} className={inputCls} />
      </label>
    </div>
  );
}

/* ---- main (client-only, no SSR) ---- */

function CalendarAppInner() {
  const [library, setLibrary] = useState<Library>(initLibrary);
  const [step, setStep] = useState<"home" | "plan" | "preview">("home");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Plan>(blankPlan);
  const [showDates, setShowDates] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
    } catch {}
  }, [library]);

  const current = currentId ? library.plans[currentId] : null;
  const planList = Object.values(library.plans).sort((a, b) => b.updatedAt - a.updatedAt);

  const currentDays = current ? daysInRange(current.startDate, current.endDate, current.includeWeekends) : [];
  const currentStatus = current ? rangeStatus(current.startDate, current.endDate, current.includeWeekends) : { valid: false, orderBad: false, noWeekdays: false, count: 0 };
  const draftStatus = rangeStatus(draft.startDate, draft.endDate, draft.includeWeekends);

  function patchPlan(id: string, patch: Partial<Plan>) {
    setLibrary((lib) => ({ plans: { ...lib.plans, [id]: { ...lib.plans[id], ...patch, updatedAt: Date.now() } } }));
  }
  function createFromDraft() {
    const plan = { ...draft, updatedAt: Date.now() };
    setLibrary((lib) => ({ plans: { ...lib.plans, [plan.id]: plan } }));
    setCurrentId(plan.id);
    setDraft(blankPlan());
    setShowDates(false);
    setStep("plan");
  }
  function openPlan(id: string) {
    setCurrentId(id);
    setShowDates(false);
    setStep("plan");
  }
  function viewPlan(id: string) {
    setCurrentId(id);
    setStep("preview");
  }
  function duplicatePlan(id: string) {
    const src = library.plans[id];
    if (!src) return;
    const copy: Plan = { ...src, id: crypto.randomUUID(), title: src.title ? `${src.title} (copy)` : "Untitled (copy)", items: structuredClone(src.items), updatedAt: Date.now() };
    setLibrary((lib) => ({ plans: { ...lib.plans, [copy.id]: copy } }));
  }
  function deletePlan(id: string) {
    if (!confirm("Delete this plan? This can't be undone.")) return;
    setLibrary((lib) => {
      const plans = { ...lib.plans };
      delete plans[id];
      return { plans };
    });
    if (currentId === id) {
      setCurrentId(null);
      setStep("home");
    }
  }
  function goHome() {
    setCurrentId(null);
    setShowDates(false);
    setStep("home");
  }
  function addItem(dayKey: string) {
    if (!current) return;
    const item: Item = { id: crypto.randomUUID(), text: "", note: "", type: "post" };
    patchPlan(current.id, { items: { ...current.items, [dayKey]: [...(current.items[dayKey] || []), item] } });
  }
  function updateItem(dayKey: string, itemId: string, patch: Partial<Item>) {
    if (!current) return;
    patchPlan(current.id, { items: { ...current.items, [dayKey]: (current.items[dayKey] || []).map((it) => (it.id === itemId ? { ...it, ...patch } : it)) } });
  }
  function removeItem(dayKey: string, itemId: string) {
    if (!current) return;
    patchPlan(current.id, { items: { ...current.items, [dayKey]: (current.items[dayKey] || []).filter((it) => it.id !== itemId) } });
  }

  // ---- preview screen ----
  if (step === "preview" && current) {
    return (
      <>
        <Backdrop />
        <Preview plan={current} onBack={goHome} onSetLogo={(logo) => patchPlan(current.id, { logo })} />
      </>
    );
  }

  return (
    <>
      <Backdrop />
      <main className="min-h-screen">
        {step === "home" ? (
          <>
            <TopBar />
            <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
              <header className="mb-10">
                <Wordmark size="lg" />
                <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                  Plan it, preview it, ship it.
                </h1>
                <p className="mt-3 max-w-md text-stone-500">
                  Turn any range of dates into a content calendar you can preview as a table or export as an image.
                </p>
              </header>

              <Home plans={planList} onOpen={openPlan} onView={viewPlan} onDuplicate={duplicatePlan} onDelete={deletePlan} />

              <section className="mt-8 rounded-3xl border border-stone-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_16px_36px_-22px_rgba(28,25,23,0.2)] sm:p-7">
                <h2 className="mb-5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-stone-400">New plan</h2>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700">Title</span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="e.g. July content plan"
                    className={inputCls}
                  />
                </label>

                <div className="mt-4">
                  <DateRangeFields
                    startDate={draft.startDate}
                    endDate={draft.endDate}
                    onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
                  />
                </div>

                <div className="mt-4">
                  <WeekendToggle on={draft.includeWeekends} onToggle={() => setDraft((d) => ({ ...d, includeWeekends: !d.includeWeekends }))} />
                </div>

                {draftStatus.orderBad && <p className="mt-3 text-sm text-red-600">End date must be on or after the start date.</p>}
                {draftStatus.noWeekdays && <p className="mt-3 text-sm text-red-600">No weekdays in this range. Turn on weekends to include Sat/Sun.</p>}

                <button
                  onClick={createFromDraft}
                  disabled={!draftStatus.valid}
                  className="group mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-stone-800 to-stone-950 px-6 py-3.5 font-semibold text-white shadow-[0_2px_4px_rgba(28,25,23,0.18),0_12px_24px_-12px_rgba(28,25,23,0.5)] transition hover:-translate-y-0.5 hover:shadow-[0_4px_8px_rgba(28,25,23,0.2),0_18px_32px_-12px_rgba(28,25,23,0.55)] active:translate-y-0 disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300 disabled:shadow-none disabled:hover:translate-y-0 sm:w-auto"
                >
                  Create content plan
                  {draftStatus.valid && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-sm font-medium text-white/90">
                      {draftStatus.count} days
                    </span>
                  )}
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </section>
            </div>
          </>
        ) : (
          current && (
            <>
              <TopBar
                right={
                  <button onClick={goHome} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition hover:text-stone-900">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                    All plans
                  </button>
                }
              />
              <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
                <div className="mb-6">
                  <input
                    type="text"
                    value={current.title}
                    onChange={(e) => patchPlan(current.id, { title: e.target.value })}
                    placeholder="Untitled plan"
                    className="font-display w-full bg-transparent text-2xl font-bold tracking-tight text-stone-900 outline-none placeholder:text-stone-300"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <p className="text-sm text-stone-500">
                      {currentDays.length > 0
                        ? `${format(currentDays[0], "MMM d")} – ${format(currentDays[currentDays.length - 1], "MMM d, yyyy")} · ${currentDays.length} days`
                        : "No dates set"}
                    </p>
                    <button onClick={() => setShowDates((v) => !v)} className="text-sm font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
                      {showDates ? "Close" : "Edit dates"}
                    </button>
                    <button onClick={() => viewPlan(current.id)} className="text-sm font-medium text-stone-900 underline-offset-4 hover:underline">
                      Preview & download →
                    </button>
                  </div>
                </div>

                {showDates && (
                  <section className="mb-6 rounded-2xl border border-stone-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_12px_28px_-18px_rgba(28,25,23,0.16)]">
                    <DateRangeFields startDate={current.startDate} endDate={current.endDate} onChange={(patch) => patchPlan(current.id, patch)} />
                    <div className="mt-4">
                      <WeekendToggle on={current.includeWeekends} onToggle={() => patchPlan(current.id, { includeWeekends: !current.includeWeekends })} />
                    </div>
                    {currentStatus.orderBad && <p className="mt-3 text-sm text-red-600">End date must be on or after the start date.</p>}
                    {currentStatus.noWeekdays && <p className="mt-3 text-sm text-red-600">No weekdays in this range. Turn on weekends to include Sat/Sun.</p>}
                  </section>
                )}

                {currentDays.length > 0 ? (
                  <div className="space-y-4">
                    {currentDays.map((d) => {
                      const key = format(d, "yyyy-MM-dd");
                      return (
                        <DayCard
                          key={key}
                          date={d}
                          items={current.items[key] || []}
                          onAddItem={() => addItem(key)}
                          onUpdateItem={(id, patch) => updateItem(key, id, patch)}
                          onRemoveItem={(id) => removeItem(key, id)}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-2xl border border-dashed border-stone-300 bg-white/50 px-4 py-10 text-center text-sm text-stone-400">
                    No days to plan. Use “Edit dates” to set a range.
                  </p>
                )}

                <div className="mt-10 flex flex-wrap items-center justify-center gap-4 border-t border-stone-200/70 pt-6">
                  {TYPES.map((t) => (
                    <div key={t.id} className="flex items-center gap-1.5">
                      <span className={`h-3 w-3 rounded-full ${t.dot}`} />
                      <span className="text-xs text-stone-500">{t.label}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex justify-center gap-3">
                  <button onClick={() => viewPlan(current.id)} className="rounded-xl bg-stone-900 px-8 py-3 font-semibold text-white transition hover:bg-stone-800 active:scale-[0.99]">
                    Preview & download
                  </button>
                  <button onClick={goHome} className="rounded-xl border border-stone-200 bg-white px-6 py-3 font-medium text-stone-600 transition hover:border-stone-300">
                    Done
                  </button>
                </div>
              </div>
            </>
          )
        )}
      </main>
    </>
  );
}

const CalendarApp = dynamic(() => Promise.resolve(CalendarAppInner), { ssr: false });
export default CalendarApp;