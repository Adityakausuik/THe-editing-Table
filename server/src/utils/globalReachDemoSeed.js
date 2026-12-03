import crypto from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import BrandCollaboration from "../models/BrandCollaboration.model.js";
import { ensureBrandCollaborationsSchema, getPostgresPool } from "../db/postgres.js";
import { listPostgresCmsRecords } from "../db/cmsRepository.js";
import { listPostgresSiteSettings, savePostgresSiteSetting } from "../db/siteSettingsRepository.js";
import { isPostgresMediaReferenced } from "../db/mediaRepository.js";
import { invalidateCmsCache, setCache, deleteCache } from "../config/redis.js";
import { sanitizeFilename } from "./fileUtils.js";
import { extractMediaPaths } from "./mediaCleanup.js";

export const DEMO_COUNTRIES = [
  {
    id: "IN",
    code: "IN",
    name: "India",
    flag: "🇮🇳",
    flagUrl: "",
    city: "Chandigarh",
    label: "Chandigarh, India",
    lat: 30.7333,
    lon: 76.7794,
    active: true,
    featured: true,
    isDemo: true,
    order: 1
  },
  {
    id: "AE",
    code: "AE",
    name: "United Arab Emirates",
    flag: "🇦🇪",
    flagUrl: "",
    city: "Dubai",
    label: "Dubai, United Arab Emirates",
    lat: 25.2048,
    lon: 55.2708,
    active: true,
    featured: true,
    isDemo: true,
    order: 2
  },
  {
    id: "AU",
    code: "AU",
    name: "Australia",
    flag: "🇦🇺",
    flagUrl: "",
    city: "Sydney",
    label: "Sydney, Australia",
    lat: -33.8688,
    lon: 151.2093,
    active: true,
    featured: true,
    isDemo: true,
    order: 3
  },
  {
    id: "US",
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    flagUrl: "",
    city: "New York",
    label: "New York, United States",
    lat: 40.7128,
    lon: -74.006,
    active: true,
    featured: true,
    isDemo: true,
    order: 4
  },
  {
    id: "GB",
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    flagUrl: "",
    city: "London",
    label: "London, United Kingdom",
    lat: 51.5074,
    lon: -0.1278,
    active: true,
    featured: false,
    isDemo: true,
    order: 5
  }
];

const DEMO_CLIENT_SPECS = [
  {
    slug: "demo-aarav-mehta-saffron-frame",
    clientName: "Aarav Mehta",
    brandName: "Saffron Frame Productions",
    title: "Royal Udaipur Wedding Suite",
    country: "India",
    countryCode: "IN",
    city: "Chandigarh",
    latitude: 30.7333,
    longitude: 76.7794,
    category: "Luxury Wedding Cinema",
    rating: 4.9,
    collaborationDate: "2025-11-12",
    testimonial: "Sample demo feedback: balanced skin tones across candlelit palace shots with cohesive multi-cam rhythm.",
    shortDescription: "Sample demo project: Multi-day luxury wedding edit, atmospheric sound design, and custom LUT finishing.",
    palette: ["#263D2D", "#4F6F52", "#D8C39E"],
    initials: "AM",
    displayOrder: 1
  },
  {
    slug: "demo-ananya-kapoor-marigold-heritage",
    clientName: "Ananya Kapoor",
    brandName: "Marigold Heritage Films",
    title: "Jaipur Heritage Celebration Film",
    country: "India",
    countryCode: "IN",
    city: "Udaipur",
    latitude: 24.5854,
    longitude: 73.7125,
    category: "Destination Edit",
    rating: 4.8,
    collaborationDate: "2025-12-18",
    testimonial: "Sample demo feedback: thoughtful emotional pacing and timely draft revisions for our three-day celebration.",
    shortDescription: "Sample demo project: Same-week teaser turnaround paired with full feature documentary assembly.",
    palette: ["#3B5741", "#78926E", "#E6D5BA"],
    initials: "AK",
    displayOrder: 2
  },
  {
    slug: "demo-rohan-kulkarni-dakshin-cinema",
    clientName: "Rohan Kulkarni",
    brandName: "Dakshin Cinema House",
    title: "Monsoon Editorial Colour Pass",
    country: "India",
    countryCode: "IN",
    city: "Mumbai",
    latitude: 19.076,
    longitude: 72.8777,
    category: "Commercial Colour Grading",
    rating: 5.0,
    collaborationDate: "2026-01-24",
    testimonial: "Sample demo feedback: film print contrast and dialogue clarity transformed our raw coastal footage.",
    shortDescription: "Sample demo project: Bespoke 35mm emulation grade and Dolby-ready stereo mixdown.",
    palette: ["#5B4636", "#8B6F56", "#EFE4D4"],
    initials: "RK",
    displayOrder: 3
  },
  {
    slug: "demo-tariq-al-hashimi-oasis-horizon",
    clientName: "Tariq Al-Hashimi",
    brandName: "Oasis Horizon Films",
    title: "Desert Dusk Gala Highlight",
    country: "United Arab Emirates",
    countryCode: "AE",
    city: "Dubai",
    latitude: 25.2048,
    longitude: 55.2708,
    category: "Event & Gala Cinema",
    rating: 4.9,
    collaborationDate: "2026-01-09",
    testimonial: "Sample demo feedback: seamless twilight colour matching between drone passes and handheld ceremony footage.",
    shortDescription: "Sample demo project: Rapid overnight event reel and curated architectural colour suite.",
    palette: ["#6D4C32", "#A57C58", "#F3E5D0"],
    initials: "TH",
    displayOrder: 4
  },
  {
    slug: "demo-layla-mansour-mirage-light",
    clientName: "Layla Mansour",
    brandName: "Mirage Light Collective",
    title: "Louvre Promenade Campaign",
    country: "United Arab Emirates",
    countryCode: "AE",
    city: "Abu Dhabi",
    latitude: 24.4539,
    longitude: 54.3773,
    category: "Editorial & Fashion Film",
    rating: 4.7,
    collaborationDate: "2026-02-14",
    testimonial: "Sample demo feedback: refined tonal restraint that kept desert highlights organic and crisp.",
    shortDescription: "Sample demo project: Clean editorial montage and frame-accurate social cutdowns.",
    palette: ["#3F4E4F", "#6A7B7C", "#DCD7C9"],
    initials: "LM",
    displayOrder: 5
  },
  {
    slug: "demo-liam-callaghan-harbourline",
    clientName: "Liam Callaghan",
    brandName: "Harbourline Motion",
    title: "Byron Coast Feature Documentary",
    country: "Australia",
    countryCode: "AU",
    city: "Sydney",
    latitude: -33.8688,
    longitude: 151.2093,
    category: "Coastal Feature Edit",
    rating: 4.8,
    collaborationDate: "2025-10-20",
    testimonial: "Sample demo feedback: crisp outdoor wind cleanup and bright, luminous coastal colour science.",
    shortDescription: "Sample demo project: Multi-camera audio restoration and sunlit narrative colour finish.",
    palette: ["#274957", "#4D7C8A", "#DFECEF"],
    initials: "LC",
    displayOrder: 6
  },
  {
    slug: "demo-chloe-henderson-southern-coast",
    clientName: "Chloe Henderson",
    brandName: "Southern Coast Cinema",
    title: "Yarra Vineyard Anthology",
    country: "Australia",
    countryCode: "AU",
    city: "Melbourne",
    latitude: -37.8136,
    longitude: 144.9631,
    category: "Vineyard Wedding Film",
    rating: 4.9,
    collaborationDate: "2026-02-02",
    testimonial: "Sample demo feedback: effortless communication across time zones and consistently polished master deliveries.",
    shortDescription: "Sample demo project: Narrative vows assembly with warm dusk grading.",
    palette: ["#3E5641", "#6D8B74", "#EFEAD8"],
    initials: "CH",
    displayOrder: 7
  },
  {
    slug: "demo-ethan-brooks-hudson-ridge",
    clientName: "Ethan Brooks",
    brandName: "Hudson Ridge Films",
    title: "Upstate Conservatory Special",
    country: "United States",
    countryCode: "US",
    city: "New York",
    latitude: 40.7128,
    longitude: -74.006,
    category: "Brand & Editorial Film",
    rating: 4.9,
    collaborationDate: "2025-09-15",
    testimonial: "Sample demo feedback: tight architectural pacing and accurate neutral greens throughout indoor sequences.",
    shortDescription: "Sample demo project: Commercial launch cut and tactile film grain finishing.",
    palette: ["#2E382E", "#5A6B5C", "#E2E6DC"],
    initials: "EB",
    displayOrder: 8
  },
  {
    slug: "demo-maya-chen-pacific-light",
    clientName: "Maya Chen",
    brandName: "Pacific Light Collective",
    title: "Big Sur Horizon Short",
    country: "United States",
    countryCode: "US",
    city: "Los Angeles",
    latitude: 34.0522,
    longitude: -118.2437,
    category: "Anamorphic Colour Suite",
    rating: 4.8,
    collaborationDate: "2026-01-30",
    testimonial: "Sample demo feedback: halation control and smooth teal-to-amber sunset roll-off elevated every frame.",
    shortDescription: "Sample demo project: Anamorphic showcase assembly and bespoke look development.",
    palette: ["#43536B", "#7C8FA6", "#F2DEC8"],
    initials: "MC",
    displayOrder: 9
  },
  {
    slug: "demo-oliver-grant-thames-reel",
    clientName: "Oliver Grant",
    brandName: "Thames Reel House",
    title: "Cotswolds Manor Feature",
    country: "United Kingdom",
    countryCode: "GB",
    city: "London",
    latitude: 51.5074,
    longitude: -0.1278,
    category: "Editorial Documentary",
    rating: 4.9,
    collaborationDate: "2026-02-19",
    testimonial: "Sample demo feedback: subtle classic grading under overcast skies with impeccable string score mixing.",
    shortDescription: "Sample demo project: Feature highlight film and archival colour balance for heritage interiors.",
    palette: ["#32433A", "#5C7567", "#E8E3D8"],
    initials: "OG",
    displayOrder: 10
  }
];

function escapeXml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildAvatarSvg(initials, [bgDark, bgLight, accent]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgDark}"/>
        <stop offset="100%" stop-color="${bgLight}"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#g)"/>
    <circle cx="195" cy="45" r="56" fill="${accent}" fill-opacity="0.16"/>
    <circle cx="48" cy="205" r="44" fill="${accent}" fill-opacity="0.12"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FBF9F4" font-family="Georgia, serif" font-size="82" font-weight="600" letter-spacing="2">${escapeXml(initials)}</text>
  </svg>`;
}

function buildPortfolioStillSvg(spec) {
  const [bgDark, bgLight, accent] = spec.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="sky" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgDark}"/>
        <stop offset="55%" stop-color="${bgLight}"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#sky)"/>
    <rect x="0" y="0" width="640" height="34" fill="#111612" fill-opacity="0.72"/>
    <rect x="0" y="326" width="640" height="34" fill="#111612" fill-opacity="0.72"/>
    <circle cx="515" cy="128" r="88" fill="#FFFFFF" fill-opacity="0.12"/>
    <path d="M0 286 Q160 225 340 264 T640 242 L640 326 L0 326 Z" fill="${bgDark}" fill-opacity="0.52"/>
    <text x="42" y="168" fill="#FBF9F4" font-family="Georgia, serif" font-size="30" font-weight="600">${escapeXml(spec.title)}</text>
    <text x="42" y="204" fill="#E8DFCE" font-family="Arial, sans-serif" font-size="16" letter-spacing="2">${escapeXml(`${spec.city.toUpperCase()} • ${spec.countryCode}`)}</text>
  </svg>`;
}

/**
 * Generates and batch-stores missing demo WebP assets inside Neon PostgreSQL in one transaction
 * so serverless seeding executes in ~1–2 seconds with zero duplicate blobs.
 */
async function ensureDemoMediaAssets(specs, userId) {
  const renderedAssets = await Promise.all(
    specs.flatMap((spec) => [
      sharp(Buffer.from(buildAvatarSvg(spec.initials, spec.palette)))
        .webp({ quality: 88 })
        .toBuffer()
        .then((buffer) => ({
          key: `avatar:${spec.slug}`,
          buffer,
          checksum: crypto.createHash("sha256").update(buffer).digest("hex"),
          originalName: `${spec.slug}-avatar.webp`,
          folder: "clients",
          width: 240,
          height: 240,
          altText: `${spec.clientName} demo portrait`
        })),
      sharp(Buffer.from(buildPortfolioStillSvg(spec)))
        .webp({ quality: 88 })
        .toBuffer()
        .then((buffer) => ({
          key: `thumb:${spec.slug}`,
          buffer,
          checksum: crypto.createHash("sha256").update(buffer).digest("hex"),
          originalName: `${spec.slug}-thumb.webp`,
          folder: "brands",
          width: 640,
          height: 360,
          altText: `${spec.title} demo portfolio thumbnail`
        }))
    ])
  );

  const pool = getPostgresPool();
  const checksums = [...new Set(renderedAssets.map((a) => a.checksum))];
  const existingRes = await pool.query(
    'SELECT "checksum", "url" FROM "media" WHERE "checksum" = ANY($1::text[])',
    [checksums]
  );
  const urlByChecksum = new Map(existingRes.rows.map((row) => [row.checksum, row.url]));

  const missingAssets = [];
  const seenMissingChecksums = new Set();
  for (const asset of renderedAssets) {
    if (!urlByChecksum.has(asset.checksum) && !seenMissingChecksums.has(asset.checksum)) {
      seenMissingChecksums.add(asset.checksum);
      missingAssets.push(asset);
    }
  }

  if (missingAssets.length > 0) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      let validUploadedBy = null;
      if (userId) {
        const userCheck = await client.query('SELECT "_id" FROM "users" WHERE "_id" = $1', [userId]);
        if (userCheck.rows.length) validUploadedBy = userId;
      }

      const mediaValues = [];
      const mediaPlaceholders = [];
      const chunkValues = [];
      const chunkPlaceholders = [];
      const warmCacheEntries = [];

      missingAssets.forEach((asset, idx) => {
        const mediaId = crypto.randomBytes(12).toString("hex");
        const { cleanName, uniqueSuffix } = sanitizeFilename(asset.originalName);
        const ext = path.extname(asset.originalName) || ".webp";
        const filename = `${cleanName}-${uniqueSuffix}${ext}`;
        const mediaPath = `${asset.folder}/${filename}`;
        const mediaUrl = `/uploads/${asset.folder}/${filename}`;
        const size = asset.buffer.length;

        const mBase = mediaValues.length;
        mediaValues.push(
          mediaId, filename, asset.originalName, "image/webp", size,
          mediaUrl, mediaPath, asset.folder, asset.altText, asset.checksum,
          asset.width, asset.height, validUploadedBy
        );
        mediaPlaceholders.push(
          `($${mBase + 1}, $${mBase + 2}, $${mBase + 3}, $${mBase + 4}, $${mBase + 5}, $${mBase + 6}, $${mBase + 7}, $${mBase + 8}, $${mBase + 9}, $${mBase + 10}, $${mBase + 11}, $${mBase + 12}, NULL, 'completed', 1, FALSE, $${mBase + 13}, now(), now())`
        );

        const cBase = chunkValues.length;
        chunkValues.push(mediaId, 0, size, 0, size - 1, asset.buffer, asset.checksum);
        chunkPlaceholders.push(
          `($${cBase + 1}, $${cBase + 2}, $${cBase + 3}, $${cBase + 4}, $${cBase + 5}, $${cBase + 6}, $${cBase + 7})`
        );

        urlByChecksum.set(asset.checksum, mediaUrl);
        warmCacheEntries.push([
          `media:meta:${mediaPath}`,
          {
            _id: mediaId,
            id: mediaId,
            filename,
            originalName: asset.originalName,
            mimeType: "image/webp",
            size,
            url: mediaUrl,
            path: mediaPath,
            category: asset.folder,
            altText: asset.altText,
            checksum: asset.checksum,
            width: asset.width,
            height: asset.height,
            duration: null,
            isVideo: false,
            totalChunks: 1
          }
        ]);
        // Maintain index reference for clarity
        void idx;
      });

      await client.query(
        `INSERT INTO "media" (
          "_id", "filename", "original_name", "mime_type", "size",
          "url", "path", "category", "alt_text", "checksum",
          "width", "height", "duration", "upload_status", "total_chunks",
          "is_video", "uploaded_by", "created_at", "updated_at"
        ) VALUES ${mediaPlaceholders.join(", ")}`,
        mediaValues
      );

      await client.query(
        `INSERT INTO "media_chunks" (
          "media_id", "chunk_index", "chunk_size", "offset_start", "offset_end", "data", "sha256"
        ) VALUES ${chunkPlaceholders.join(", ")}`,
        chunkValues
      );

      await client.query("COMMIT");
      await Promise.all(warmCacheEntries.map(([k, v]) => setCache(k, v, 3600).catch(() => {})));
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  const urlMap = new Map();
  renderedAssets.forEach((asset) => {
    urlMap.set(asset.key, urlByChecksum.get(asset.checksum));
  });
  return urlMap;
}

export async function seedGlobalReachDemoData(userId = null) {
  await ensureBrandCollaborationsSchema();

  const existingSettingsRows = await listPostgresSiteSettings(["globalReach"]);
  const existingGlobalReach = existingSettingsRows?.[0]?.value || {};

  const currentCountries = Array.isArray(existingGlobalReach.countries)
    ? existingGlobalReach.countries.map((c) => ({ ...c }))
    : [];
  const currentLocations = Array.isArray(existingGlobalReach.locations)
    ? existingGlobalReach.locations.map((l) => ({ ...l }))
    : [];

  let countriesSynced = 0;
  for (const demoCountry of DEMO_COUNTRIES) {
    const existingCountryIdx = currentCountries.findIndex(
      (c) => String(c.code || "").toUpperCase() === demoCountry.code
    );
    if (existingCountryIdx === -1) {
      currentCountries.push({
        id: demoCountry.code,
        code: demoCountry.code,
        name: demoCountry.name,
        flag: demoCountry.flag,
        flagUrl: "",
        active: true,
        isDemo: true,
        order: currentCountries.length + 1
      });
      countriesSynced += 1;
    } else if (currentCountries[existingCountryIdx].active === false) {
      currentCountries[existingCountryIdx].active = true;
      countriesSynced += 1;
    }

    const existingLocIdx = currentLocations.findIndex(
      (l) => String(l.countryCode || "").toUpperCase() === demoCountry.code
    );
    if (existingLocIdx === -1) {
      currentLocations.push({
        id: `demo-${demoCountry.code.toLowerCase()}`,
        country: demoCountry.name,
        city: demoCountry.city,
        label: demoCountry.label,
        countryCode: demoCountry.code,
        flag: demoCountry.flag,
        flagUrl: "",
        lat: demoCountry.lat,
        lon: demoCountry.lon,
        active: true,
        featured: demoCountry.featured,
        isDemo: true,
        order: currentLocations.length + 1
      });
    } else if (currentLocations[existingLocIdx].active === false) {
      currentLocations[existingLocIdx].active = true;
    }
  }

  currentCountries.sort((a, b) => {
    const aIsIn = String(a.code || "").toUpperCase() === "IN";
    const bIsIn = String(b.code || "").toUpperCase() === "IN";
    if (aIsIn && !bIsIn) return -1;
    if (!aIsIn && bIsIn) return 1;
    return (a.order ?? 999) - (b.order ?? 999);
  });

  await savePostgresSiteSetting({
    key: "globalReach",
    group: "general",
    description: "Global Reach Country Marquee configuration and international presence settings",
    updatedBy: userId || null,
    value: {
      enabled: existingGlobalReach.enabled !== false,
      heading:
        existingGlobalReach.heading ||
        "TRUSTED BY PREMIERE PRODUCTION HOUSES & CREATIVE AGENCIES",
      description:
        existingGlobalReach.description ||
        "Collaborating with creative teams, production houses and businesses across the globe to bring visual stories to life.",
      speed: Number(existingGlobalReach.speed) > 0 ? Number(existingGlobalReach.speed) : 35,
      direction: ["left", "right"].includes(existingGlobalReach.direction)
        ? existingGlobalReach.direction
        : "left",
      pauseOnHover: existingGlobalReach.pauseOnHover !== false,
      countries: currentCountries.map((c, idx) => ({ ...c, order: idx + 1 })),
      locations: currentLocations.map((l, idx) => ({ ...l, order: idx + 1 })),
      cities: Array.isArray(existingGlobalReach.cities) ? existingGlobalReach.cities : []
    }
  });

  const existingRecords = await listPostgresCmsRecords(BrandCollaboration, {
    orderField: "displayOrder",
    admin: true
  });
  const existingSlugs = new Set(existingRecords.map((r) => String(r.slug || "").toLowerCase()));
  const baseOrder = existingRecords.reduce(
    (max, item) => Math.max(max, Number(item.displayOrder ?? item.order ?? 0) || 0),
    0
  );

  const missingSpecs = DEMO_CLIENT_SPECS.filter((spec) => !existingSlugs.has(spec.slug));
  const skippedCount = DEMO_CLIENT_SPECS.length - missingSpecs.length;
  let seededCount = 0;

  if (missingSpecs.length > 0) {
    const assetUrls = await ensureDemoMediaAssets(missingSpecs, userId);

    const rowValues = [];
    const rowPlaceholders = [];
    const now = new Date();

    for (const spec of missingSpecs) {
      const id = crypto.randomBytes(12).toString("hex");
      const clientPhoto = assetUrls.get(`avatar:${spec.slug}`) || "";
      const coverImage = assetUrls.get(`thumb:${spec.slug}`) || "";

      const doc = new BrandCollaboration({
        _id: id,
        title: spec.title,
        slug: spec.slug,
        brandName: spec.brandName,
        brandLogo: clientPhoto,
        clientName: spec.clientName,
        clientPhoto,
        country: spec.country,
        countryCode: spec.countryCode,
        city: spec.city,
        latitude: spec.latitude,
        longitude: spec.longitude,
        shortDescription: spec.shortDescription,
        fullDescription: spec.shortDescription,
        testimonial: spec.testimonial,
        rating: spec.rating,
        category: spec.category,
        coverImage,
        collaborationDate: spec.collaborationDate,
        projectDate: spec.collaborationDate,
        isDemo: true,
        featured: spec.displayOrder <= 4,
        published: true,
        displayOrder: baseOrder + spec.displayOrder
      });
      await doc.validate();
      const d = doc.toObject();
      const p = rowValues.length;
      rowValues.push(
        id, d.title, d.slug, d.brandName, d.brandLogo, d.clientName, d.clientPhoto,
        d.country, d.countryCode, d.city, d.latitude, d.longitude, d.shortDescription,
        d.fullDescription, d.testimonial, d.rating, d.category, d.coverImage,
        d.collaborationDate, d.projectDate, true, Boolean(d.featured), true,
        d.displayOrder, now, now
      );
      rowPlaceholders.push(
        `($${p + 1}, $${p + 2}, $${p + 3}, $${p + 4}, $${p + 5}, $${p + 6}, $${p + 7}, $${p + 8}, $${p + 9}, $${p + 10}, $${p + 11}, $${p + 12}, $${p + 13}, $${p + 14}, $${p + 15}, $${p + 16}, $${p + 17}, $${p + 18}, $${p + 19}, $${p + 20}, $${p + 21}, $${p + 22}, $${p + 23}, $${p + 24}, 0, $${p + 25}, $${p + 26})`
      );
    }

    const pool = getPostgresPool();
    const insertRes = await pool.query(
      `INSERT INTO "brandcollaborations" (
        "_id", "title", "slug", "brand_name", "brand_logo", "client_name", "client_photo",
        "country", "country_code", "city", "latitude", "longitude", "short_description",
        "full_description", "testimonial", "rating", "category", "cover_image",
        "collaboration_date", "project_date", "is_demo", "featured", "published",
        "display_order", "__v", "created_at", "updated_at"
      ) VALUES ${rowPlaceholders.join(", ")} ON CONFLICT ("slug") DO NOTHING`,
      rowValues
    );
    seededCount = insertRes.rowCount || missingSpecs.length;
  }

  await invalidateCmsCache("BrandCollaboration");

  return {
    seededCount,
    skippedCount,
    countriesSynced,
    totalDemoTargets: DEMO_CLIENT_SPECS.length
  };
}

export async function clearGlobalReachDemoData(userId = null) {
  await ensureBrandCollaborationsSchema();
  const pool = getPostgresPool();

  const deletedRowsRes = await pool.query(
    'DELETE FROM "brandcollaborations" WHERE "is_demo" = TRUE RETURNING "client_photo", "brand_logo", "cover_image"'
  );
  const deletedRows = deletedRowsRes.rows || [];

  const uniqueMediaUrls = [
    ...new Set(
      deletedRows.flatMap((row) =>
        extractMediaPaths({
          coverImage: row.cover_image,
          brandLogo: row.brand_logo,
          clientPhoto: row.client_photo
        })
      )
    )
  ];

  if (uniqueMediaUrls.length > 0) {
    const refResults = await Promise.all(
      uniqueMediaUrls.map(async (url) => ({
        url,
        referenced: await isPostgresMediaReferenced(url).catch(() => true)
      }))
    );
    const unreferencedUrls = refResults.filter((r) => !r.referenced).map((r) => r.url);
    if (unreferencedUrls.length > 0) {
      const targetMediaRes = await pool.query(
        'SELECT "_id", "path" FROM "media" WHERE "url" = ANY($1::text[])',
        [unreferencedUrls]
      );
      const mediaIds = targetMediaRes.rows.map((r) => r._id);
      if (mediaIds.length > 0) {
        await pool.query('DELETE FROM "media_chunks" WHERE "media_id" = ANY($1::text[])', [mediaIds]);
        await pool.query('DELETE FROM "media" WHERE "_id" = ANY($1::text[])', [mediaIds]);
        await Promise.all(
          targetMediaRes.rows.flatMap((r) => [
            deleteCache(`media:meta:${r._id}`).catch(() => {}),
            deleteCache(`media:meta:${r.path}`).catch(() => {})
          ])
        );
      }
    }
  }

  const existingSettingsRows = await listPostgresSiteSettings(["globalReach"]);
  const existingGlobalReach = existingSettingsRows?.[0]?.value || null;
  let removedDemoCountries = 0;
  let removedDemoLocations = 0;
  let removedDemoCities = 0;

  if (existingGlobalReach && typeof existingGlobalReach === "object") {
    const prevCountries = Array.isArray(existingGlobalReach.countries) ? existingGlobalReach.countries : [];
    const prevLocations = Array.isArray(existingGlobalReach.locations) ? existingGlobalReach.locations : [];
    const prevCities = Array.isArray(existingGlobalReach.cities) ? existingGlobalReach.cities : [];

    const nextCountries = prevCountries
      .filter((c) => !c?.isDemo)
      .map((c, idx) => ({ ...c, order: idx + 1 }));
    const nextLocations = prevLocations
      .filter((l) => !l?.isDemo)
      .map((l, idx) => ({ ...l, order: idx + 1 }));
    const nextCities = prevCities
      .filter((c) => !c?.isDemo)
      .map((c, idx) => ({ ...c, order: idx + 1 }));

    removedDemoCountries = prevCountries.length - nextCountries.length;
    removedDemoLocations = prevLocations.length - nextLocations.length;
    removedDemoCities = prevCities.length - nextCities.length;

    if (removedDemoCountries > 0 || removedDemoLocations > 0 || removedDemoCities > 0) {
      await savePostgresSiteSetting({
        key: "globalReach",
        group: "general",
        description: "Global Reach Country Marquee configuration and international presence settings",
        updatedBy: userId || null,
        value: {
          ...existingGlobalReach,
          countries: nextCountries,
          locations: nextLocations,
          cities: nextCities
        }
      });
    }
  }

  await invalidateCmsCache("BrandCollaboration");

  return {
    deletedCollaborations: deletedRows.length,
    removedDemoCountries,
    removedDemoLocations,
    removedDemoCities
  };
}
