"use client";

import { useState, type ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export default function Tabs({ items, initial }: { items: TabItem[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? items[0]?.id);
  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-slate-800">
        {items.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className={
              tab.id === active
                ? "border-b-2 border-sky-500 px-4 py-2.5 text-sm font-semibold text-white"
                : "border-b-2 border-transparent px-4 py-2.5 text-sm text-slate-400 hover:text-slate-200"
            }
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="pt-5">
        {items.map((tab) => (
          <div key={tab.id} hidden={tab.id !== active}>
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  );
}
