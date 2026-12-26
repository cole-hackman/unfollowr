"use client";
// Adapted from Magic UI "file-tree" (MIT, see LICENSE.md), cut down to what a
// read-only tree needs. Folders open and close with a CSS grid transition in
// place of the Radix accordion, and closed folders stay in the HTML.
import { useState, type ReactNode } from "react";
import { File as FileIcon, FileCheck2, Folder as FolderIcon, FolderOpen } from "lucide-react";
import clsx from "clsx";

export function Tree({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="space-y-1 text-sm">
      {children}
    </ul>
  );
}

export function Folder({ name, defaultOpen = false, children }: { name: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = open ? FolderOpen : FolderIcon;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left font-medium text-[color:var(--text)] transition-colors hover:bg-[color:var(--primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]"
      >
        <Icon size={16} className="shrink-0 text-[color:var(--primary)]" aria-hidden />
        <span className="break-all">{name}</span>
      </button>
      <div
        className={clsx(
          "grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none",
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        )}
      >
        <ul className="ml-3.5 min-h-0 space-y-1 overflow-hidden border-l border-[color:var(--border)] pl-3">{children}</ul>
      </div>
    </li>
  );
}

/** `needed` marks the files the reader has to pick. */
export function File({ name, needed = false }: { name: string; needed?: boolean }) {
  const Icon = needed ? FileCheck2 : FileIcon;
  return (
    <li
      className={clsx(
        "flex w-fit items-center gap-2 rounded-md px-1.5 py-1",
        needed
          ? "bg-[color:var(--primary-soft)] font-medium text-[color:var(--primary-hover)]"
          : "text-[color:var(--text-muted)]",
      )}
    >
      <Icon size={16} className="shrink-0" aria-hidden />
      <span className="break-all">{name}</span>
      {needed && <span className="sr-only">(needed)</span>}
    </li>
  );
}
