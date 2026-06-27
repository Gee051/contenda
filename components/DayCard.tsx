"use client";

import { format, isWeekend } from "date-fns";
import { Item } from "@/lib/types";
import ItemEditor from "@/components/ItemEditor";

type Props = {
  date: Date;
  items: Item[];
  onAddItem: () => void;
  onUpdateItem: (id: string, patch: Partial<Item>) => void;
  onRemoveItem: (id: string) => void;
};

export default function DayCard({ date, items, onAddItem, onUpdateItem, onRemoveItem }: Props) {
  const weekend = isWeekend(date);
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04),0_12px_28px_-18px_rgba(28,25,23,0.18)]">
      <div className="flex">
        <div
          className={`flex w-[68px] shrink-0 flex-col items-center justify-start gap-0.5 border-r border-stone-200/70 px-2 py-4 ${
            weekend ? "bg-amber-50/50" : "bg-stone-50/70"
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">{format(date, "EEE")}</span>
          <span className="font-display text-2xl font-bold leading-none text-stone-900">{format(date, "d")}</span>
          <span className="text-[11px] uppercase tracking-wide text-stone-400">{format(date, "MMM")}</span>
        </div>

        <div className="flex-1 space-y-3 p-4">
          {items.length === 0 && (
            <p className="text-sm text-stone-300">Nothing planned yet.</p>
          )}
          {items.map((item) => (
            <ItemEditor
              key={item.id}
              item={item}
              onChange={(patch) => onUpdateItem(item.id, patch)}
              onRemove={() => onRemoveItem(item.id)}
            />
          ))}
          <button
            onClick={onAddItem}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition hover:text-stone-900"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add content
          </button>
        </div>
      </div>
    </div>
  );
}