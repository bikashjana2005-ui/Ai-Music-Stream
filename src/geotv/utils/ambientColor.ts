import { useEffect, useMemo, useState } from 'react';

export interface AmbientRgbColor {
  r: number;
  g: number;
  b: number;
  hex: string;
  rgb: string; // "r, g, b"
}

export interface AmbientPalette {
  primary: AmbientRgbColor;
  secondary: AmbientRgbColor;
  source: 'thumbnail' | 'fallback';
}

const DEFAULT_PRIMARY_HEX = '#D90026';
const DEFAULT_SECONDARY_HEX = '#6D28D9';
const MAX_CACHE_ENTRIES = 80;

const paletteCache = new Map<string, AmbientPalette>();

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function makeColor(r: number, g: number, b: number): AmbientRgbColor {
  const cr = clamp(Math.round(r), 0, 255);
  const cg = clamp(Math.round(g), 0, 255);
  const cb = clamp(Math.round(b), 0, 255);
  return {
    r: cr,
    g: cg,
    b: cb,
    hex: rgbToHex(cr, cg, cb),
    rgb: `${cr}, ${cg}, ${cb}`,
  };
}

export function parseHexToRgb(hex: string | undefined, fallbackHex: string): AmbientRgbColor {
  const raw = (hex || fallbackHex).trim().replace('#', '');
  const expanded =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return parseHexToRgb(fallbackHex, '#D90026');
  }
  const num = parseInt(expanded, 16);
  return makeColor((num >> 16) & 255, (num >> 8) & 255, num & 255);
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  h /= 6;
  return { h: h * 360, s, l };
}

function hslToRgb(h: number, s: number, l: number): AmbientRgbColor {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 1);
  const ln = clamp(l, 0, 1);

  if (sn === 0) {
    const gray = ln * 255;
    return makeColor(gray, gray, gray);
  }

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  return makeColor(
    hue2rgb(hn + 1 / 3) * 255,
    hue2rgb(hn) * 255,
    hue2rgb(hn - 1 / 3) * 255
  );
}

/**
 * Calibrates an extracted thumbnail color into a refined ambient cinema glow tone
 * so dark frames still glow atmospherically and bright frames don't wash out text.
 */
function tuneForAmbientGlow(color: AmbientRgbColor): AmbientRgbColor {
  const { h, s, l } = rgbToHsl(color.r, color.g, color.b);
  const tunedS = s < 0.08 ? s : clamp(s * 1.18, 0.34, 0.84);
  const tunedL = clamp(l, 0.34, 0.58);
  return hslToRgb(h, tunedS, tunedL);
}

function buildCompanionSecondary(primary: AmbientRgbColor): AmbientRgbColor {
  const { h, s, l } = rgbToHsl(primary.r, primary.g, primary.b);
  const shiftedHue = (h + 36) % 360;
  return hslToRgb(shiftedHue, clamp(s * 0.9, 0.28, 0.76), clamp(l * 0.88, 0.28, 0.52));
}

function hueDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function extractPaletteFromPixels(data: Uint8ClampedArray): AmbientPalette | null {
  interface Bucket {
    rSum: number;
    gSum: number;
    bSum: number;
    count: number;
    scoreSum: number;
  }

  // 4-bit quantized RGB buckets (up to 4096 possible keys, sparse in practice)
  const buckets = new Map<number, Bucket>();

  // Sample every pixel in the downsampled 48x27 frame
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 140) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const { s, l } = rgbToHsl(r, g, b);

    // Down-weight crushed blacks and blown-out whites so cinema scenes stay colorful
    if (l < 0.06 || l > 0.95) continue;

    const midLumWeight = 1 - Math.abs(l - 0.48) * 1.35;
    const clampedLumWeight = clamp(midLumWeight, 0.18, 1);
    const vibrancyWeight = 0.28 + Math.pow(s, 1.35) * 2.2;
    const pixelScore = vibrancyWeight * clampedLumWeight;

    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
      existing.scoreSum += pixelScore;
    } else {
      buckets.set(key, {
        rSum: r,
        gSum: g,
        bSum: b,
        count: 1,
        scoreSum: pixelScore,
      });
    }
  }

  if (buckets.size === 0) return null;

  const ranked = Array.from(buckets.values())
    .map((b) => {
      const avgR = b.rSum / b.count;
      const avgG = b.gSum / b.count;
      const avgB = b.bSum / b.count;
      const hsl = rgbToHsl(avgR, avgG, avgB);
      return {
        color: makeColor(avgR, avgG, avgB),
        hsl,
        score: b.scoreSum,
        count: b.count,
      };
    })
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (!best) return null;

  const primary = tuneForAmbientGlow(best.color);

  // Find a harmonious secondary color from the same thumbnail that is perceptibly distinct
  const distinctSecondary = ranked.find((entry) => {
    if (entry === best) return false;
    const hDist = hueDistanceDeg(entry.hsl.h, best.hsl.h);
    const lDist = Math.abs(entry.hsl.l - best.hsl.l);
    return (hDist >= 32 || lDist >= 0.22) && entry.count >= Math.max(2, best.count * 0.08);
  });

  const secondary = distinctSecondary
    ? tuneForAmbientGlow(distinctSecondary.color)
    : buildCompanionSecondary(primary);

  return {
    primary,
    secondary,
    source: 'thumbnail',
  };
}

function loadAndExtractFromUrl(url: string): Promise<AmbientPalette | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !url) {
      resolve(null);
      return;
    }

    const img = new Image();
    const isSameOrigin =
      url.startsWith('/') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith(window.location.origin);

    if (!isSameOrigin) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';

    let settled = false;
    const finish = (result: AmbientPalette | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };

    const timeoutId = window.setTimeout(() => finish(null), 4500);

    img.onload = () => {
      try {
        const w = 48;
        const h = 27;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const extracted = extractPaletteFromPixels(imageData.data);
        finish(extracted);
      } catch {
        // Canvas tainted by CORS or decoding failure — let caller try next thumbnail candidate
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = url;
  });
}

function setCachedPalette(key: string, value: AmbientPalette) {
  if (paletteCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = paletteCache.keys().next().value;
    if (oldestKey) paletteCache.delete(oldestKey);
  }
  paletteCache.set(key, value);
}

export interface UseAmbientPaletteOptions {
  /** Ordered thumbnail/poster URLs to try (e.g. [program.thumbnail, channel.posterImage, channel.logoUrl]) */
  imageUrls: Array<string | undefined | null>;
  fallbackPrimary?: string;
  fallbackSecondary?: string;
  enabled?: boolean;
}

export function buildFallbackPalette(
  fallbackPrimary?: string,
  fallbackSecondary?: string
): AmbientPalette {
  const primary = tuneForAmbientGlow(
    parseHexToRgb(fallbackPrimary, DEFAULT_PRIMARY_HEX)
  );
  const secondary = fallbackSecondary
    ? tuneForAmbientGlow(parseHexToRgb(fallbackSecondary, DEFAULT_SECONDARY_HEX))
    : buildCompanionSecondary(primary);

  return {
    primary,
    secondary,
    source: 'fallback',
  };
}

/**
 * Dynamically extracts the dominant and secondary ambient glow colors from a video thumbnail,
 * with LRU caching and graceful CORS-safe fallback to local poster/accent colors.
 */
export function useAmbientPalette({
  imageUrls,
  fallbackPrimary,
  fallbackSecondary,
  enabled = true,
}: UseAmbientPaletteOptions): AmbientPalette {
  const normalizedUrls = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of imageUrls) {
      const trimmed = raw?.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      list.push(trimmed);
    }
    return list;
  }, [imageUrls.join('|')]);

  const fallbackPalette = useMemo(
    () => buildFallbackPalette(fallbackPrimary, fallbackSecondary),
    [fallbackPrimary, fallbackSecondary]
  );

  const cacheKey = normalizedUrls[0] || '';

  const [palette, setPalette] = useState<AmbientPalette>(() => {
    if (cacheKey && paletteCache.has(cacheKey)) {
      return paletteCache.get(cacheKey)!;
    }
    return fallbackPalette;
  });

  useEffect(() => {
    if (!enabled) return;

    // Immediate cached hit or instant fallback transition (zero blank flash)
    if (cacheKey && paletteCache.has(cacheKey)) {
      setPalette(paletteCache.get(cacheKey)!);
      return;
    }

    setPalette(fallbackPalette);

    if (normalizedUrls.length === 0) return;

    let cancelled = false;

    const runExtraction = async () => {
      for (const candidateUrl of normalizedUrls) {
        if (cancelled) return;
        const cached = paletteCache.get(candidateUrl);
        if (cached) {
          setPalette(cached);
          if (cacheKey) setCachedPalette(cacheKey, cached);
          return;
        }
        const extracted = await loadAndExtractFromUrl(candidateUrl);
        if (cancelled) return;
        if (extracted) {
          setCachedPalette(candidateUrl, extracted);
          if (cacheKey) setCachedPalette(cacheKey, extracted);
          setPalette(extracted);
          return;
        }
      }
    };

    void runExtraction();

    return () => {
      cancelled = true;
    };
  }, [enabled, cacheKey, normalizedUrls, fallbackPalette]);

  return palette;
}
