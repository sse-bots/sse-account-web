"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  const hasLabel = Boolean(label && label.trim().length > 0);

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : hasLabel ? label : "Copy to clipboard"}
      aria-label={copied ? "Copied" : hasLabel ? label : "Copy"}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-200 transition hover:border-indigo-500 hover:bg-slate-800 ${
        hasLabel ? "gap-1.5 px-2.5 py-1.5" : "h-7 w-7 p-0"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {hasLabel && <span className="text-emerald-300">Copied</span>}
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {hasLabel && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
