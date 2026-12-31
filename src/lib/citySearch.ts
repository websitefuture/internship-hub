import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STATE_NAME, usPlaces } from "./gazetteer";
import type { GeoResult } from "./types";

type City = {
  name: string;
  region: string;
  code: string;
  population: number;
  result: GeoResult;
};

const normalize = (s: string) => s.toLowerCase().normalize("NFD")
  .replace(/\p{M}/gu, "").replace(/[.'’]/g, "").replace(/[\s-]+/g, " ").trim()
  .replace(/^saint /, "st ").replace(/^new york city\b/, "new york");

let index: Map<string, City[]> | undefined;

// This index stays on the server. Census covers small US towns, GeoNames supplies
// city centers and helps distinguish places with the same name by population.
// GeoNames cities15000, CC BY 4.0. Attribution and license are in /terms.
function buildIndex() {
  const cities = new Map<string, City>();
  const countries = new Intl.DisplayNames("en", { type: "region" });
  const countryNames = new Map<string, string>();
  function add(city: string, state: string, countryCode: string, lat: number, lng: number, population: number) {
    const us = countryCode === "us";
    const code = us ? state : countryCode;
    if (!countryNames.has(countryCode)) countryNames.set(countryCode, countries.of(countryCode.toUpperCase()) ?? countryCode);
    const country = countryNames.get(countryCode)!;
    const region = us ? STATE_NAME[state] : country;
    if (!region || !city || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (city === "New York City" && state === "ny") city = "New York";
    const name = normalize(city);
    const key = [name, code, countryCode].join("|");
    const existing = cities.get(key);
    if (existing && existing.population >= population) return;
    const label = !us && city === region ? city : city + ", " + region;
    cities.set(key, {
      name, region: normalize(region), code, population,
      result: { label, fullLabel: label, lat, lng, countryCode, town: label },
    });
  }

  for (const p of usPlaces()) add(p.label.split(",")[0], p.st, "us", p.lat, p.lng, 0);

  // Read the bundled TSV in one pass. No remote service or browser download per keystroke.
  let data = "";
  try {
    data = readFileSync(join(process.cwd(), "node_modules/cities-15000-structured/dist/cities15000.txt"), "utf8");
  } catch {
    console.warn("[geocode] GeoNames unavailable, using Census places only");
  }
  for (const line of data.split("\n")) {
    const [, city, , , lat, lng, , , country, , state, , , , population] = line.split("\t");
    if (country) add(city, state.toLowerCase(), country.toLowerCase(), +lat, +lng, +population);
  }

  const buckets = new Map<string, City[]>();
  for (const city of cities.values()) {
    const first = city.name[0];
    if (!buckets.has(first)) buckets.set(first, []);
    buckets.get(first)!.push(city);
  }
  return buckets;
}

// Keep both readings of "Kansas City": a multi-word city name, or a name
// followed by a region. A comma explicitly marks the split when present.
function interpretations(q: string) {
  const [name, ...suffix] = q.replace(/^\s*nyc\b/i, "New York").replace(/^\s*philly\b/i, "Philadelphia")
    .replace(/[\s,]+(?:us|usa|united states)\s*$/i, "").split(",").map(normalize).filter(Boolean);
  if (!name || name.length < 2) return [];
  if (suffix.length) return [{ name, region: suffix[0] }];
  const forms = [{ name, region: "" }];
  for (let i = name.indexOf(" "); i !== -1; i = name.indexOf(" ", i + 1)) {
    if (i >= 2) forms.push({ name: name.slice(0, i), region: name.slice(i + 1) });
  }
  return forms;
}

function inRegion(city: City, region: string) {
  return !region || city.code === region || city.region.startsWith(region) ||
    (region === "uk" && city.code === "gb") ||
    ((region === "usa" || region === "united states") && city.result.countryCode === "us");
}

// Bounded spelling correction, only if nothing actually starts with the query.
// Never autocorrect an address, a short fragment or the requested state.
function edits(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (a.length === b.length) {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (i + 1 < a.length && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return 1;
  }
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    let best = row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + Number(a[i - 1] !== b[j - 1]));
      diagonal = above;
      best = Math.min(best, row[j]);
    }
    if (best > max) return max + 1;
  }
  return row[b.length];
}

export function suggestCities(query: string): GeoResult[] {
  if (query.length > 100 || /\d/.test(query)) return [];
  const forms = interpretations(query);
  if (!forms.length) return [];
  index ??= buildIndex();
  const candidates = index.get(forms[0].name[0]) ?? [];
  const scores = new Map<City, number>();
  for (const { name, region } of forms) {
    for (const city of candidates) {
      if (!city.name.startsWith(name) || !inRegion(city, region)) continue;
      // Short prefixes like "New" should still offer New York and New Orleans.
      const exact = city.name === name && (region || name.length > 3 || city.population >= 100_000);
      const score = exact ? 0 : city.result.countryCode === "us" && city.population ? 1 : 2;
      scores.set(city, Math.min(score, scores.get(city) ?? Infinity));
    }
  }
  if (!scores.size) {
    for (const { name, region } of forms) {
      if (name.length < 5) continue;
      const max = name.length >= 12 ? 3 : name.length >= 8 ? 2 : 1;
      for (const city of candidates) {
        if (city.name[1] !== name[1] || !inRegion(city, region)) continue;
        const distance = edits(name, city.name, max);
        if (distance <= max) scores.set(city, Math.min(distance, scores.get(city) ?? Infinity));
      }
    }
  }
  return [...scores].sort(([a, sa], [b, sb]) =>
    sa - sb || b.population - a.population || a.name.length - b.name.length || a.result.label.localeCompare(b.result.label)
  ).slice(0, 4).map(([city]) => city.result);
}
