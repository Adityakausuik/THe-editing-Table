// Standard ISO 3166-1 alpha-2 countries with flags
export const WORLD_COUNTRIES = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "MC", name: "Monaco", flag: "🇲🇨" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "NO", name: "Norway", flag: "🇳🇴" },
  { code: "DK", name: "Denmark", flag: "🇩🇰" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
  { code: "IE", name: "Ireland", flag: "🇮🇪" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "GR", name: "Greece", flag: "🇬🇷" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "QA", name: "Qatar", flag: "🇶🇦" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "BR", name: "Brazil", flag: "🇧🇷" },
  { code: "MX", name: "Mexico", flag: "🇲🇽" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦" },
  { code: "TR", name: "Turkey", flag: "🇹🇷" },
  { code: "EG", name: "Egypt", flag: "🇪🇬" },
  { code: "TH", name: "Thailand", flag: "🇹🇭" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩" },
  { code: "MY", name: "Malaysia", flag: "🇲🇾" },
  { code: "PH", name: "Philippines", flag: "🇵🇭" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
  { code: "HU", name: "Hungary", flag: "🇭🇺" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "IS", name: "Iceland", flag: "🇮🇸" },
  { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
  { code: "CL", name: "Chile", flag: "🇨🇱" },
  { code: "CO", name: "Colombia", flag: "🇨🇴" },
  { code: "AR", name: "Argentina", flag: "🇦🇷" },
  { code: "IL", name: "Israel", flag: "🇮🇱" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
  { code: "TW", name: "Taiwan", flag: "🇹🇼" },
  { code: "KW", name: "Kuwait", flag: "🇰🇼" },
  { code: "BH", name: "Bahrain", flag: "🇧🇭" },
  { code: "OM", name: "Oman", flag: "🇴🇲" }
];

export const COUNTRY_COORDINATE_LOOKUP = {
  IN: { city: "Chandigarh", lat: 30.7333, lon: 76.7794 },
  CH: { city: "Zurich", lat: 47.3769, lon: 8.5417 },
  GB: { city: "London", lat: 51.5074, lon: -0.1278 },
  CA: { city: "Toronto", lat: 43.6532, lon: -79.3832 },
  US: { city: "New York", lat: 40.7128, lon: -74.0060 },
  FR: { city: "Paris", lat: 48.8566, lon: 2.3522 },
  IT: { city: "Milan", lat: 45.4642, lon: 9.1900 },
  AE: { city: "Dubai", lat: 25.2048, lon: 55.2708 },
  JP: { city: "Tokyo", lat: 35.6762, lon: 139.6503 },
  AU: { city: "Sydney", lat: -33.8688, lon: 151.2093 },
  MC: { city: "Monaco", lat: 43.7384, lon: 7.4246 },
  DE: { city: "Berlin", lat: 52.5200, lon: 13.4050 },
  SG: { city: "Singapore", lat: 1.3521, lon: 103.8198 },
  ES: { city: "Madrid", lat: 40.4168, lon: -3.7038 },
  NL: { city: "Amsterdam", lat: 52.3676, lon: 4.9041 },
  NZ: { city: "Auckland", lat: -36.8485, lon: 174.7633 },
  BR: { city: "Sao Paulo", lat: -23.5505, lon: -46.6333 },
  SE: { city: "Stockholm", lat: 59.3293, lon: 18.0686 },
  NO: { city: "Oslo", lat: 59.9139, lon: 10.7522 },
  DK: { city: "Copenhagen", lat: 55.6761, lon: 12.5683 },
  IE: { city: "Dublin", lat: 53.3498, lon: -6.2603 },
  BE: { city: "Brussels", lat: 50.8503, lon: 4.3517 },
  AT: { city: "Vienna", lat: 48.2082, lon: 16.3738 },
  PT: { city: "Lisbon", lat: 38.7223, lon: -9.1393 },
  GR: { city: "Athens", lat: 37.9838, lon: 23.7275 },
  SA: { city: "Riyadh", lat: 24.7136, lon: 46.6753 },
  QA: { city: "Doha", lat: 25.2854, lon: 51.5310 },
  KR: { city: "Seoul", lat: 37.5665, lon: 126.9780 },
  MX: { city: "Mexico City", lat: 19.4326, lon: -99.1332 },
  ZA: { city: "Cape Town", lat: -33.9249, lon: 18.4241 },
  TR: { city: "Istanbul", lat: 41.0082, lon: 28.9784 },
  EG: { city: "Cairo", lat: 30.0444, lon: 31.2357 },
  TH: { city: "Bangkok", lat: 13.7563, lon: 100.5018 },
  ID: { city: "Jakarta", lat: -6.2088, lon: 106.8456 },
  MY: { city: "Kuala Lumpur", lat: 3.1390, lon: 101.6869 },
  PH: { city: "Manila", lat: 14.5995, lon: 120.9842 },
  VN: { city: "Ho Chi Minh City", lat: 10.8231, lon: 106.6297 },
  PL: { city: "Warsaw", lat: 52.2297, lon: 21.0122 },
  CZ: { city: "Prague", lat: 50.0755, lon: 14.4378 },
  HU: { city: "Budapest", lat: 47.4979, lon: 19.0402 },
  FI: { city: "Helsinki", lat: 60.1699, lon: 24.9384 },
  IS: { city: "Reykjavik", lat: 64.1466, lon: -21.9426 },
  LU: { city: "Luxembourg", lat: 49.6116, lon: 6.1319 },
  CL: { city: "Santiago", lat: -33.4489, lon: -70.6693 },
  CO: { city: "Bogota", lat: 4.7110, lon: -74.0721 },
  AR: { city: "Buenos Aires", lat: -34.6037, lon: -58.3816 },
  IL: { city: "Tel Aviv", lat: 32.0853, lon: 34.7818 },
  HK: { city: "Hong Kong", lat: 22.3193, lon: 114.1694 },
  TW: { city: "Taipei", lat: 25.0330, lon: 121.5654 },
  KW: { city: "Kuwait City", lat: 29.3759, lon: 47.9774 },
  BH: { city: "Manama", lat: 26.2285, lon: 50.5860 },
  OM: { city: "Muscat", lat: 23.5880, lon: 58.3829 }
};

const COUNTRY_NAME_ALIASES = {
  "united kingdom": "GB",
  "uk": "GB",
  "u.k.": "GB",
  "england": "GB",
  "great britain": "GB",
  "britain": "GB",
  "scotland": "GB",
  "wales": "GB",
  "united states": "US",
  "united states of america": "US",
  "usa": "US",
  "u.s.a": "US",
  "u.s.a.": "US",
  "u.s.": "US",
  "america": "US",
  "united arab emirates": "AE",
  "uae": "AE",
  "u.a.e": "AE",
  "dubai": "AE",
  "abu dhabi": "AE",
  "south korea": "KR",
  "korea": "KR",
  "republic of korea": "KR",
  "russia": "RU",
  "russian federation": "RU",
  "vietnam": "VN",
  "viet nam": "VN",
  "czech republic": "CZ",
  "czechia": "CZ",
  "turkey": "TR",
  "turkiye": "TR",
  "holland": "NL",
  "hong kong": "HK",
  "taiwan": "TW",
  "macau": "MO",
  "macao": "MO",
  "deutschland": "DE"
};

const CITY_TO_ISO_MAP = {
  "mumbai": "IN",
  "bombay": "IN",
  "new delhi": "IN",
  "delhi": "IN",
  "chandigarh": "IN",
  "bengaluru": "IN",
  "bangalore": "IN",
  "hyderabad": "IN",
  "chennai": "IN",
  "kolkata": "IN",
  "pune": "IN",
  "jaipur": "IN",
  "udaipur": "IN",
  "goa": "IN",
  "london": "GB",
  "manchester": "GB",
  "edinburgh": "GB",
  "paris": "FR",
  "cannes": "FR",
  "nice": "FR",
  "lyon": "FR",
  "milan": "IT",
  "milano": "IT",
  "rome": "IT",
  "venice": "IT",
  "florence": "IT",
  "zurich": "CH",
  "geneva": "CH",
  "basel": "CH",
  "tokyo": "JP",
  "osaka": "JP",
  "kyoto": "JP",
  "dubai": "AE",
  "abu dhabi": "AE",
  "new york": "US",
  "nyc": "US",
  "los angeles": "US",
  "san francisco": "US",
  "miami": "US",
  "chicago": "US",
  "beverly hills": "US",
  "toronto": "CA",
  "vancouver": "CA",
  "montreal": "CA",
  "sydney": "AU",
  "melbourne": "AU",
  "monaco": "MC",
  "monte carlo": "MC",
  "singapore": "SG",
  "berlin": "DE",
  "munich": "DE",
  "frankfurt": "DE",
  "madrid": "ES",
  "barcelona": "ES",
  "amsterdam": "NL",
  "seoul": "KR",
  "hong kong": "HK",
  "auckland": "NZ",
  "doha": "QA",
  "riyadh": "SA",
  "lisbon": "PT",
  "brussels": "BE",
  "vienna": "AT",
  "stockholm": "SE",
  "copenhagen": "DK",
  "oslo": "NO",
  "dublin": "IE",
  "bangkok": "TH",
  "kuala lumpur": "MY",
  "jakarta": "ID",
  "sao paulo": "BR",
  "rio de janeiro": "BR",
  "mexico city": "MX",
  "johannesburg": "ZA",
  "cape town": "ZA",
  "cairo": "EG",
  "istanbul": "TR",
  "athens": "GR",
  "warsaw": "PL",
  "prague": "CZ"
};

function normalizeGeoKey(value = "") {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const ISO_NAME_CACHE = {};
const NAME_TO_ISO_CACHE = { ...COUNTRY_NAME_ALIASES };

for (const c of WORLD_COUNTRIES) {
  ISO_NAME_CACHE[c.code] = c.name;
  NAME_TO_ISO_CACHE[normalizeGeoKey(c.name)] = c.code;
}

let extendedNamesLoaded = false;
function ensureExtendedNames() {
  if (extendedNamesLoaded) return;
  extendedNamesLoaded = true;
  try {
    const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
    const skipCodes = new Set(["EU", "UN", "EZ", "ZZ", "QO", "XA", "XB", "UK", "FX", "SU", "AC", "CP", "DG", "EA", "IC", "TA"]);
    for (let i = 65; i <= 90; i += 1) {
      for (let j = 65; j <= 90; j += 1) {
        const code = String.fromCharCode(i, j);
        if (skipCodes.has(code)) continue;
        const name = displayNames.of(code);
        if (name && name !== code && !/unknown region/i.test(name)) {
          if (!ISO_NAME_CACHE[code]) ISO_NAME_CACHE[code] = name;
          const key = normalizeGeoKey(name);
          if (!NAME_TO_ISO_CACHE[key]) NAME_TO_ISO_CACHE[key] = code;
        }
      }
    }
  } catch {
    // Safe fallback if Intl.DisplayNames is unsupported
  }
}

export function resolveCountryIsoCode(rawCode, rawCountryName, rawCity) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) {
    return code === "UK" ? "GB" : code;
  }

  // Most globe records already have ISO codes; avoid building the full locale
  // lookup during startup unless a name actually needs resolving.
  ensureExtendedNames();

  const countrySegments = String(rawCountryName || "")
    .split(",")
    .map((part) => normalizeGeoKey(part))
    .filter(Boolean);
  for (const key of [...countrySegments].reverse()) {
    if (NAME_TO_ISO_CACHE[key]) return NAME_TO_ISO_CACHE[key];
    if (/^[a-z]{2}$/.test(key)) {
      const upper = key.toUpperCase();
      return upper === "UK" ? "GB" : upper;
    }
  }

  const citySegments = String(rawCity || "")
    .split(",")
    .map((part) => normalizeGeoKey(part))
    .filter(Boolean);
  for (const key of citySegments) {
    if (CITY_TO_ISO_MAP[key]) return CITY_TO_ISO_MAP[key];
    if (NAME_TO_ISO_CACHE[key]) return NAME_TO_ISO_CACHE[key];
  }
  return "";
}

export function getCountryNameByCode(code) {
  const norm = String(code || "").trim().toUpperCase();
  if (!norm) return "";
  const canonical = norm === "UK" ? "GB" : norm;
  if (!ISO_NAME_CACHE[canonical]) ensureExtendedNames();
  return ISO_NAME_CACHE[canonical] || "";
}

export function getCountryCoordinates(isoCode, countryName, city) {
  const resolved = resolveCountryIsoCode(isoCode, countryName, city);
  if (resolved && COUNTRY_COORDINATE_LOOKUP[resolved]) {
    return COUNTRY_COORDINATE_LOOKUP[resolved];
  }
  return null;
}

export function getCountryByCode(code) {
  if (!code) return null;
  const upper = String(code).trim().toUpperCase();
  const canonical = upper === "UK" ? "GB" : upper;
  const known = WORLD_COUNTRIES.find((c) => c.code === canonical);
  if (known) return known;
  const name = getCountryNameByCode(canonical);
  if (!name) return null;
  const codePoints = [...canonical].map((c) => 127397 + c.charCodeAt(0));
  return { code: canonical, name, flag: String.fromCodePoint(...codePoints) };
}

export function getFlagEmoji(code) {
  const country = getCountryByCode(code);
  if (country?.flag) return country.flag;
  if (!code || code.length !== 2) return "🌐";
  // Generate emoji flag from 2-letter ISO code
  const codePoints = [...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
