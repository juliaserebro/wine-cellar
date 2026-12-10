// Country name -> flag emoji, for the wine countries you're likely to meet.
const CODES: Record<string, string> = {
  france: "FR", italy: "IT", spain: "ES", portugal: "PT", germany: "DE", austria: "AT", switzerland: "CH",
  greece: "GR", hungary: "HU", slovenia: "SI", croatia: "HR", georgia: "GE", romania: "RO", bulgaria: "BG",
  moldova: "MD", lebanon: "LB", israel: "IL", turkey: "TR", cyprus: "CY", "south africa": "ZA",
  "united states": "US", usa: "US", "united states of america": "US", canada: "CA", mexico: "MX", chile: "CL",
  argentina: "AR", uruguay: "UY", brazil: "BR", australia: "AU", "new zealand": "NZ", england: "GB",
  "united kingdom": "GB", uk: "GB", china: "CN", japan: "JP", morocco: "MA", czechia: "CZ", "czech republic": "CZ",
  slovakia: "SK", luxembourg: "LU", serbia: "RS", "north macedonia": "MK", armenia: "AM", ukraine: "UA",
};

export function flag(country: string | null | undefined): string {
  const code = country ? CODES[country.trim().toLowerCase()] : undefined;
  if (!code) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** "🇿🇦 Stellenbosch" style place line. */
export function place(w: { region: string | null; country: string | null }) {
  const f = flag(w.country);
  const name = w.region || w.country || "";
  return [f, name].filter(Boolean).join(" ");
}

/** Two-letter country code, e.g. "FR", or null if unknown. */
export function countryCode(country: string | null | undefined): string | null {
  return country ? CODES[country.trim().toLowerCase()] ?? null : null;
}

/** Region filter label: "FR · Beaujolais", or just "IL" when only the country is known. */
export function regionLabel(w: { region: string | null; country: string | null }) {
  const code = countryCode(w.country);
  if (!w.region) return code ?? w.country ?? "";
  return code ? `${code} · ${w.region}` : w.region;
}
