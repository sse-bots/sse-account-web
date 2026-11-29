"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Pipette } from "lucide-react";

const DEFAULT_SWATCHES = [
  "#6366f1",
  "#10b981",
  "#3b82f6",
  "#06b6d4",
  "#8b5cf6",
  "#f59e0b",
  "#f97316",
  "#ec4899",
  "#f43f5e",
  "#22c55e",
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toH = (v: number) =>
    clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * Parses HEX (#rgb / #rrggbb / rrggbb), RGB/RGBA (rgb(r,g,b) or r,g,b),
 * HSL/HSLA (hsl(h, s%, l%)), or any valid CSS named colour into `#rrggbb`.
 */
export function parseAnyColorToHex(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  // 1. Hex (#abc, #aabbcc, or without #)
  const hexMatch = input.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const rgb = hexToRgb(hexMatch[1]);
    return rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : null;
  }

  // 2. rgb(...) / rgba(...) or raw "99, 102, 241"
  const rgbMatch = input.match(
    /^(?:rgba?\s*\(\s*)?(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(?:\s*[,/]\s*[\d.%]+)?\s*\)?$/i
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      return rgbToHex(r, g, b);
    }
    return null;
  }

  // 3. hsl(...) / hsla(...)
  const hslMatch = input.match(
    /^hsla?\s*\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*[, ]\s*(\d+(?:\.\d+)?)%\s*[, ]\s*(\d+(?:\.\d+)?)%(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i
  );
  if (hslMatch) {
    return hslToHex(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
  }

  // 4. Browser CSS colour name / modern syntax fallback (e.g. "crimson", "dodgerblue", "oklch(...)")
  if (typeof document !== "undefined") {
    try {
      const ctx = document.createElement("canvas").getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#010203";
        ctx.fillStyle = input;
        const first = ctx.fillStyle;
        ctx.fillStyle = "#fdfeff";
        ctx.fillStyle = input;
        const second = ctx.fillStyle;
        if (first === second) {
          if (/^#[0-9a-fA-F]{6}$/.test(first)) return first.toLowerCase();
          const m = first.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
          if (m) return rgbToHex(Number(m[1]), Number(m[2]), Number(m[3]));
        }
      }
    } catch {
      /* ignore canvas errors */
    }
  }

  return null;
}

export function ColorPickerField({
  label = "Accent Colour",
  value,
  onChange,
  presets = DEFAULT_SWATCHES,
}: {
  label?: string;
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : "#6366f1";
  const [textInput, setTextInput] = useState(safeHex);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    // Sync text field when external value changes (e.g. swatch click or initial load)
    const parsedCurrent = parseAnyColorToHex(textInput);
    if (parsedCurrent !== safeHex) {
      setTextInput(safeHex);
      setInvalid(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeHex]);

  const formats = useMemo(() => {
    const rgb = hexToRgb(safeHex) || { r: 99, g: 102, b: 241 };
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return {
      hex: safeHex.toUpperCase(),
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    };
  }, [safeHex]);

  function handleTextChange(raw: string) {
    setTextInput(raw);
    const parsed = parseAnyColorToHex(raw);
    if (parsed) {
      setInvalid(false);
      onChange(parsed);
    } else {
      setInvalid(raw.trim().length > 0);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-300">{label}</label>
        <span className="font-mono text-[10px] text-slate-400">
          HEX · RGB · HSL · CSS Name
        </span>
      </div>

      {/* Predefined Swatches */}
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((sw) => {
          const active = safeHex === sw.toLowerCase();
          return (
            <button
              key={sw}
              type="button"
              onClick={() => {
                onChange(sw.toLowerCase());
                setTextInput(sw.toLowerCase());
                setInvalid(false);
              }}
              title={sw}
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                active ? "scale-110 border-white shadow-md" : "border-transparent"
              }`}
              style={{ backgroundColor: sw }}
            >
              {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
            </button>
          );
        })}
      </div>

      {/* Interactive Colour Wheel + Multi-Format Text Box */}
      <div className="flex flex-wrap items-center gap-2">
        <label
          title="Open Colour Picker"
          className="relative flex h-10 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-700 shadow-inner"
          style={{ backgroundColor: safeHex }}
        >
          <Pipette className="pointer-events-none h-4 w-4 text-white drop-shadow" />
          <input
            type="color"
            value={safeHex}
            onChange={(e) => {
              const next = e.target.value.toLowerCase();
              onChange(next);
              setTextInput(next);
              setInvalid(false);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <input
          value={textInput}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={() => {
            if (invalid) {
              setTextInput(safeHex);
              setInvalid(false);
            }
          }}
          placeholder="#6366f1 or rgb(99, 102, 241) or hsl(239, 84%, 67%)"
          className={`min-w-0 flex-1 rounded-xl border bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:outline-none ${
            invalid
              ? "border-rose-500"
              : "border-slate-700 focus:border-indigo-500"
          }`}
        />
      </div>

      {invalid ? (
        <p className="text-[11px] text-rose-400">
          Enter a valid HEX (#6366f1), RGB (rgb(99,102,241)), HSL (hsl(239,84%,67%)), or CSS colour name.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-400">
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-0.5">
            {formats.hex}
          </span>
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-0.5">
            {formats.rgb}
          </span>
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-0.5">
            {formats.hsl}
          </span>
        </div>
      )}
    </div>
  );
}
