import dns from "dns";
import http from "http";
import https from "https";
import net from "net";

// Reads the public website of a business the student opened: the home page and up to two pages
// that usually say what the place does. The address can come from the browser, so this refuses
// anything that is not an ordinary public website. The check runs on the address actually being
// connected to (inside `lookup`), so a name cannot pass the check and then point somewhere else.

const PAGE_TIMEOUT_MS = 5_000;
const MAX_BYTES = 700_000;
const MAX_REDIRECTS = 4;

const blocked = new net.BlockList();
for (const [a, p] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) blocked.addSubnet(a, p, "ipv4");

const lookup: net.LookupFunction = (host, _opts, cb) => {
  // IPv4 only: the private ranges are few and well known, and every site worth reading has one.
  dns.lookup(host, { family: 4, all: true }, (err, list) => {
    if (err) return cb(err, "", 4);
    if (!list.length || list.some((a) => blocked.check(a.address, "ipv4"))) return cb(new Error("blocked address"), "", 4);
    if ((_opts as dns.LookupOptions).all) return (cb as unknown as (e: null, l: dns.LookupAddress[]) => void)(null, list);
    cb(null, list[0].address, 4);
  });
};

function allowed(u: URL): boolean {
  const h = u.hostname.toLowerCase();
  return /^https?:$/.test(u.protocol) && !u.port && !u.username && h.includes(".") && !h.startsWith("[") && !net.isIP(h) && !/\.(local|internal|localhost)$/.test(h);
}

function get(u: URL): Promise<{ status: number; location?: string; type: string; body: string }> {
  return new Promise((resolve, reject) => {
    const req = (u.protocol === "https:" ? https : http).get(
      u,
      {
        lookup,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; InternshipNest/1.0; +https://internshipnest.com)", Accept: "text/html", "Accept-Encoding": "identity", "Accept-Language": "en" },
        signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        const done = () => resolve({ status: res.statusCode ?? 0, location: res.headers.location, type: res.headers["content-type"] ?? "", body: Buffer.concat(chunks).toString("utf8") });
        res.on("data", (c: Buffer) => {
          chunks.push(c);
          size += c.length;
          if (size > MAX_BYTES) {
            done();
            req.destroy();
          }
        });
        res.on("end", done);
        res.on("error", reject);
      },
    );
    req.on("error", reject);
  });
}

async function fetchPage(url: URL): Promise<{ url: URL; html: string } | null> {
  let current = url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    if (!allowed(current)) return null;
    const r = await get(current);
    if (r.status >= 300 && r.status < 400 && r.location) {
      current = new URL(r.location, current);
      continue;
    }
    return r.status === 200 && /html/i.test(r.type) ? { url: current, html: r.body } : null;
  }
  return null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "-", mdash: "-", hellip: "..." };
function decode(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? m;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : " ";
  });
}

function toText(html: string): string {
  const meta = /<meta[^>]+name=["']description["'][^>]*content=["']([^"']+)/i.exec(html)?.[1] ?? "";
  const title = /<title[^>]*>([^<]*)/i.exec(html)?.[1] ?? "";
  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(p|div|li|h[1-6]|br|section|tr|td|a|button)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const seen = new Set<string>();
  return decode(`${title}\n${meta}\n${body}`)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 2 && !seen.has(l) && seen.add(l))
    .join("\n");
}

function safely(fn: () => string): string {
  try {
    return fn();
  } catch {
    return "";
  }
}

const USEFUL = /contact|about|event|service|class|menu|program|special|news|blog|volunteer|communit|career|jobs|join|gallery|product/i;

export interface SitePage {
  url: string;
  text: string;
  email: string;
  // On the home page only: their own jobs page, and whether the site talks about interns.
  careers?: string;
  interns?: boolean;
}

// Mailboxes that are not the person who runs the place.
const WRONG_DESK = /^(franchis|partner|press|media|legal|privacy|abuse|webmaster|postmaster|no-?reply|donotreply|billing|accounts?|invoices?|wholesale|investor|returns|unsubscribe|dmca|security)/;

// A contact address the business itself links on the page.
function emailIn(html: string): string {
  for (const m of html.matchAll(/href=["']mailto:([^"'?]+)/gi)) {
    const e = decodeURIComponent(decode(m[1])).trim().toLowerCase();
    if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(e) && e.length <= 80 && !/example\.|sentry|wixpress/.test(e) && !WRONG_DESK.test(e)) return e;
  }
  return "";
}

export async function readSite(website: string): Promise<SitePage[]> {
  const home = await fetchPage(new URL(website)).catch(() => null);
  if (!home) return [];
  const pages: SitePage[] = [{ url: home.url.href, text: toText(home.html).slice(0, 4_000), email: safely(() => emailIn(home.html)) }];
  const links = new Map<string, URL>();
  let careers = "";
  for (const m of home.html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    try {
      const u = new URL(decode(m[1]), home.url);
      u.hash = "";
      const label = m[2].replace(/<[^>]+>/g, " ");
      if (/^https?:$/.test(u.protocol) && (/\bintern(s|ships?)?\b/i.test(label) || (!careers && /\b(careers?|jobs|join (us|our team)|work (with|for) us|we.re hiring|employment)\b/i.test(label)))) careers = u.href;
      if (u.host === home.url.host && u.pathname !== home.url.pathname && USEFUL.test(u.pathname + m[2].replace(/<[^>]+>/g, "")) && !/\.(pdf|jpe?g|png|webp)$/i.test(u.pathname)) links.set(u.href, u);
    } catch {
      // not a usable link
    }
  }
  // One page likely to name a contact address, and one about what they do.
  const all = [...links.values()];
  const contact = all.find((u) => /contact|about/i.test(u.pathname));
  const jobs = all.find((u) => u.href === careers);
  const picked = [jobs, contact, ...all.filter((u) => u !== contact && u !== jobs)].filter((u, i, a) => u !== undefined && a.indexOf(u) === i).slice(0, 3) as URL[];
  const more = await Promise.all(picked.map((u) => fetchPage(u).catch(() => null)));
  for (const p of more) if (p) pages.push({ url: p.url.href, text: toText(p.html).slice(0, 1_800), email: safely(() => emailIn(p.html)) });
  pages[0].careers = careers;
  pages[0].interns = pages.some((p) => /\b(interns?|internships?)\b/i.test(p.text));
  const [first, ...rest] = pages;
  // A home page with no text is a site this can't read, unless another page came through.
  return first.text.length > 80 || rest.some((p) => p.text.length > 80) ? [first, ...rest.filter((p) => p.text.length > 80)] : [];
}
