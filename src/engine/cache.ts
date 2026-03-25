import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

interface CacheEntry {
  html: string;
  title: string;
  toolType: string;
  prompt: string;
  timestamp: number;
}

const CACHE_PATH = join(process.cwd(), ".tool-cache.json");

// In-memory cache, hydrated from disk on first access
let cache: Map<string, CacheEntry> | null = null;

function normalize(prompt: string): string {
  return prompt
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

function load(): Map<string, CacheEntry> {
  if (cache) return cache;
  cache = new Map();
  try {
    if (existsSync(CACHE_PATH)) {
      const data = JSON.parse(readFileSync(CACHE_PATH, "utf-8"));
      for (const [key, entry] of Object.entries(data)) {
        cache.set(key, entry as CacheEntry);
      }
    }
  } catch {
    // Start fresh if corrupt
  }
  return cache;
}

function persist() {
  const c = load();
  const obj: Record<string, CacheEntry> = {};
  for (const [key, entry] of c.entries()) {
    obj[key] = entry;
  }
  try {
    writeFileSync(CACHE_PATH, JSON.stringify(obj, null, 2));
  } catch {
    // Non-fatal
  }
}

export function cacheGet(prompt: string): CacheEntry | null {
  const c = load();
  const key = normalize(prompt);

  // Exact match
  if (c.has(key)) return c.get(key)!;

  // Fuzzy: check if any cached key contains our query or vice versa
  for (const [cachedKey, entry] of c.entries()) {
    if (cachedKey.includes(key) || key.includes(cachedKey)) {
      // Only match if similarity is high (one is substring of the other and lengths are close)
      const ratio = Math.min(cachedKey.length, key.length) / Math.max(cachedKey.length, key.length);
      if (ratio > 0.7) return entry;
    }
  }

  return null;
}

export function cacheSet(prompt: string, html: string, title: string, toolType: string) {
  const c = load();
  const key = normalize(prompt);
  c.set(key, { html, title, toolType, prompt, timestamp: Date.now() });
  persist();
}

export function cacheList(): CacheEntry[] {
  const c = load();
  return Array.from(c.values()).sort((a, b) => b.timestamp - a.timestamp);
}

export function cacheDelete(prompt: string): boolean {
  const c = load();
  const key = normalize(prompt);
  if (c.has(key)) {
    c.delete(key);
    persist();
    return true;
  }
  // Try to find by original prompt field
  for (const [cachedKey, entry] of c.entries()) {
    if (entry.prompt === prompt || entry.title === prompt) {
      c.delete(cachedKey);
      persist();
      return true;
    }
  }
  return false;
}

export function cacheClear() {
  cache = new Map();
  persist();
}
