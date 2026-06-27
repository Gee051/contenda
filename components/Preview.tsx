"use client";

import { useRef, useState } from "react";
import { format } from "date-fns";
import { toPng } from "html-to-image";
import { Plan, TYPES } from "@/lib/types";
import { buildWeekGrid, daysInRange } from "@/lib/dates";

const GREEN = "#9FBE1B";
const typeMeta = Object.fromEntries(TYPES.map((t) => [t.id, t]));

function CalendarGrid({ plan, showLogo, gridRef }: { plan: Plan; showLogo: boolean; gridRef?: React.Ref<HTMLDivElement> }) {
  const { weeks, rows } = buildWeekGrid(plan.startDate, plan.endDate, plan.includeWeekends);
  const days = daysInRange(plan.startDate, plan.endDate, plan.includeWeekends);
  const rangeText = days.length > 0 ? `${format(days[0], "MMM d")} – ${format(days[days.length - 1], "MMM d, yyyy")}` : "";

  const templateCols = `96px repeat(${weeks.length}, 184px)`;
  const totalWidth = 96 + weeks.length * 184 + 48;

  return (
    <div ref={gridRef} className="bg-white" style={{ width: totalWidth }}>
      <div className="flex items-center justify-between gap-6 border-b-4 px-8 py-6" style={{ borderColor: GREEN }}>
        <div className="flex items-center gap-5">
          {showLogo && plan.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={plan.logo} alt="" className="h-14 w-auto max-w-[200px] object-contain" />
          )}
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-stone-900">{plan.title || "Contenda"}</h2>
            {rangeText && <p className="mt-1 text-sm font-medium uppercase tracking-wide text-stone-500">{rangeText}</p>}
          </div>
        </div>
        <span className="font-display whitespace-nowrap text-sm font-bold uppercase tracking-[0.2em]" style={{ color: GREEN }}>Content Calendar</span>
      </div>

      <div className="px-6 py-6">
        <div className="grid gap-px overflow-hidden rounded-lg bg-stone-200" style={{ gridTemplateColumns: templateCols }}>
          <div className="bg-stone-900 px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white/60">Day</div>
          {weeks.map((w) => (
            <div key={w.index} className="bg-stone-900 px-2 py-2.5 text-center text-white">
              <div className="text-xs font-bold uppercase tracking-wider">Week {w.index + 1}</div>
              <div className="text-[10px] font-medium uppercase opacity-70">{w.label}</div>
            </div>
          ))}

          {rows.map((rowLabel, r) => (
            <WeekdayRow key={rowLabel} rowLabel={rowLabel} rowIndex={r} weeks={weeks} plan={plan} />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-5">
          {TYPES.map((t) => (
            <div key={t.id} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${t.dot}`} />
              <span className="text-xs font-medium text-stone-500">{t.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekdayRow({ rowLabel, rowIndex, weeks, plan }: { rowLabel: string; rowIndex: number; weeks: ReturnType<typeof buildWeekGrid>["weeks"]; plan: Plan }) {
  return (
    <>
      <div className="flex flex-col items-center justify-center px-2 py-3 text-white" style={{ backgroundColor: GREEN }}>
        <span className="font-display text-xs font-bold uppercase">{rowLabel}</span>
      </div>
      {weeks.map((w) => {
        const cell = w.cells[rowIndex];
        if (!cell || !cell.inRange) return <div key={w.index} className="min-h-[88px] bg-stone-100/70" />;
        const items = plan.items[cell.key] || [];
        return (
          <div key={w.index} className="min-h-[88px] bg-white p-2">
            <div className="mb-1 text-right text-[10px] font-bold text-stone-400">{format(cell.date, "MMM d")}</div>
            <div className="space-y-1.5">
              {items.map((it) => {
                const m = typeMeta[it.type];
                return (
                  <div key={it.id} className="rounded-md border border-stone-100 bg-stone-50/70 px-2 py-1">
                    <div className="flex items-center gap-1">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${m.dot}`} />
                      <span className={`text-[9px] font-bold uppercase tracking-wide ${m.text}`}>{m.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-stone-800">{it.text || "Untitled"}</p>
                    {it.note && <p className="text-[10px] leading-snug text-stone-400">{it.note}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

export default function Preview({ plan, onBack, onSetLogo }: { plan: Plan; onBack: () => void; onSetLogo: (logo: string | null) => void }) {
  const [mode, setMode] = useState<"table" | "image">("table");
  const [askLogo, setAskLogo] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickLogoFile(toImageAfter: boolean) {
    const input = fileRef.current;
    if (!input) return;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { onSetLogo(reader.result as string); setAskLogo(false); if (toImageAfter) setMode("image"); };
      reader.readAsDataURL(file);
      input.value = "";
    };
    input.click();
  }

  function startImage() {
    if (plan.logo) setMode("image");
    else setAskLogo(true);
  }

  async function download() {
    if (!exportRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true });
      const a = document.createElement("a");
      const safe = (plan.title || "content-calendar").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
      a.download = `${safe}-${plan.startDate || "calendar"}.png`;
      a.href = dataUrl;
      a.click();
    } catch {
      alert("Couldn't generate the image. A very large logo can cause this — try a smaller one.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" />

      <div className="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition hover:text-stone-900">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
            All plans
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {mode === "table" ? (
              <button onClick={startImage} className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800">View as image</button>
            ) : (
              <>
                <button onClick={() => setMode("table")} className="rounded-xl px-3 py-2 text-sm font-medium text-stone-500 hover:text-stone-900">Back to table</button>
                <button onClick={() => pickLogoFile(false)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-600 hover:border-stone-300">{plan.logo ? "Change logo" : "Add logo"}</button>
                {plan.logo && <button onClick={() => onSetLogo(null)} className="rounded-xl px-3 py-2 text-sm font-medium text-stone-400 hover:text-red-600">Remove</button>}
                <button onClick={download} disabled={downloading} className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50">{downloading ? "Saving…" : "Download PNG"}</button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="overflow-x-auto rounded-2xl border border-stone-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_16px_36px_-22px_rgba(28,25,23,0.2)]">
          <CalendarGrid plan={plan} showLogo={mode === "image"} gridRef={exportRef} />
        </div>
        <p className="mt-3 text-center text-xs text-stone-400 sm:hidden">Swipe sideways to see all weeks →</p>
      </div>

      {askLogo && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-stone-900">Add a company logo?</h3>
            <p className="mt-1 text-sm text-stone-500">It sits on the heading of your calendar image. You can skip it.</p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => pickLogoFile(true)} className="flex-1 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800">Upload logo</button>
              <button onClick={() => { setAskLogo(false); setMode("image"); }} className="flex-1 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:border-stone-300">Skip</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}