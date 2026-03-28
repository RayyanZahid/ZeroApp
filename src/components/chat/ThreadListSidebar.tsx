"use client";

import {
  ThreadListPrimitive,
  ThreadListItemPrimitive,
} from "@assistant-ui/react";

function ThreadListItem() {
  return (
    <ThreadListItemPrimitive.Root className="group flex items-center gap-2 px-3 py-2.5 cursor-pointer transition-all text-white/50 hover:text-white/80 hover:bg-white/5 data-[current]:bg-indigo-500/10 data-[current]:text-indigo-400 data-[current]:border-l-2 data-[current]:border-indigo-500 border-l-2 border-transparent">
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium truncate">
          <ThreadListItemPrimitive.Title fallback="New Session" />
        </div>
      </div>
    </ThreadListItemPrimitive.Root>
  );
}

export default function ThreadListSidebar() {
  return (
    <aside className="w-60 shrink-0 border-r border-white/[0.06] bg-[#0a0a0a] flex flex-col h-full overflow-hidden">
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider">
          Sessions
        </h2>
        <ThreadListPrimitive.New className="text-[11px] text-white/50 hover:text-white/80 hover:bg-white/5 px-2 py-1 rounded-md transition-all cursor-pointer">
          + New
        </ThreadListPrimitive.New>
      </header>

      <div className="flex-1 overflow-y-auto">
        <ThreadListPrimitive.Root>
          <ThreadListPrimitive.Items components={{ ThreadListItem }} />
        </ThreadListPrimitive.Root>
      </div>
    </aside>
  );
}
