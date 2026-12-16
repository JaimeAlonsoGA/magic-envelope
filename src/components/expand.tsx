"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useUI } from "@/lib/locale";

/** "More" / "Less". It sits before what it opens, so it never moves and neither does the page. */
export function MoreButton({ open, onClick, controls, label, className = "" }: { open: boolean; onClick: () => void; controls: string; label?: string; className?: string }) {
  const ui = useUI();
  return (
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onClick}
      className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-lg hover:text-violet focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet ${className}`}>
      <ChevronDown size={18} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} /> {open ? ui.less : label ?? ui.more}
    </button>
  );
}

/** Something most people don't need, one tap away, and one tap to put back. */
export function Expand({ children, label, className = "", bodyClass = "", buttonClass = "", start = false }: { children: ReactNode; label?: string; className?: string; bodyClass?: string; buttonClass?: string; start?: boolean }) {
  const [open, setOpen] = useState(start);
  const id = useId();
  return (
    <div className={className}>
      <MoreButton open={open} onClick={() => setOpen(!open)} controls={id} label={label} className={buttonClass} />
      <div id={id} hidden={!open} className={bodyClass}>{children}</div>
    </div>
  );
}
