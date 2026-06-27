"use client";

import { Item, TYPES } from "@/lib/types";

type Props = {
  item: Item;
  onChange: (patch: Partial<Item>) => void;
  onRemove: () => void;
};

export default function ItemEditor({ item, onChange, onRemove }: Props) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <div className="flex items-start gap-2">
        <input
          type="text"
          value={item.text}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="What's going out?"
          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-stone-400"
        />
        <button
          onClick={onRemove}
          className="shrink-0 px-2 py-2 text-stone-400 hover:text-red-500"
          aria-label="Remove item"
        >
          ✕
        </button>
      </div>
      <input
        type="text"
        value={item.note}
        onChange={(e) => onChange({ note: e.target.value })}
        placeholder="Notes — optional"
        className="mt-2 w-full rounded-lg border border-transparent bg-white px-3 py-1.5 text-xs text-stone-600 outline-none placeholder:text-stone-300 focus:border-stone-200"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {TYPES.map((t) => {
          const active = item.type === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onChange({ type: t.id })}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${t.ring} ${
                active ? `${t.solid} text-white` : `bg-white ${t.text} ${t.hover}`
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}