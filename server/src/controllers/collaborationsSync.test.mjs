import test from "node:test";
import assert from "node:assert/strict";
import {
  filterPublicEntityItems,
  normalizeDocForClient,
  normalizeEntityPayload,
  normalizeIsoCountryCode
} from "./cms.controller.js";
import { isDistributedCacheReady } from "../config/redis.js";

test("isDistributedCacheReady returns false without an active distributed Redis connection", () => {
  assert.equal(isDistributedCacheReady(), false);
});

test("normalizeIsoCountryCode resolves ISO codes, country names, diacritics, aliases, and cities", () => {
  assert.equal(normalizeIsoCountryCode("fr", "France"), "FR");
  assert.equal(normalizeIsoCountryCode("uk", ""), "GB");
  assert.equal(normalizeIsoCountryCode("", "South Korea"), "KR");
  assert.equal(normalizeIsoCountryCode("", "Türkiye"), "TR");
  assert.equal(normalizeIsoCountryCode("", "Portugal"), "PT");
  assert.equal(normalizeIsoCountryCode("", "", "Dubai"), "AE");
  assert.equal(normalizeIsoCountryCode("", "", "Mumbai"), "IN");
});

test("BrandCollaboration normalizeEntityPayload handles booleans, partial slug preservation, and country auto-fill", () => {
  const created = normalizeEntityPayload("BrandCollaboration", {
    brandName: "Demo Reels Studio",
    active: "false",
    countryCode: "pt",
    city: "Lisbon"
  });
  assert.equal(created.published, false);
  assert.equal(created.isDemo, false);
  assert.equal(created.countryCode, "PT");
  assert.equal(created.country, "Portugal");
  assert.equal(created.slug, "demo-reels-studio");

  const publishedViaAlias = normalizeEntityPayload("BrandCollaboration", {
    brandName: "Atelier Noir",
    isPublished: true,
    country: "France"
  });
  assert.equal(publishedViaAlias.published, true);
  assert.equal(publishedViaAlias.countryCode, "FR");

  const partialUpdate = normalizeEntityPayload(
    "BrandCollaboration",
    { brandName: "Demo Renamed Partner", description: "Edited summary", active: true },
    { partial: true }
  );
  assert.equal(partialUpdate.slug, undefined);
  assert.equal(partialUpdate.shortDescription, "Edited summary");
  assert.equal(partialUpdate.fullDescription, "Edited summary");
  assert.equal(partialUpdate.published, true);
});

test("filterPublicEntityItems excludes demo and inactive records while keeping real collaborations starting with 'Demo'", () => {
  const input = [
    {
      _id: "1",
      brandName: "Seeded Demo Studio",
      slug: "demo-seeded",
      isDemo: true,
      published: true,
      testimonial: "Sample demo feedback: Demo copy."
    },
    {
      _id: "2",
      brandName: "Inactive Real Studio",
      slug: "inactive-real",
      isDemo: false,
      published: false,
      testimonial: "Authentic review"
    },
    {
      _id: "3",
      brandName: "Demo House Pictures",
      slug: "demo-house-pictures",
      isDemo: false,
      published: true,
      testimonial: "Authentic client collaboration."
    },
    {
      _id: "4",
      brandName: "Legacy Demo Without Flag",
      slug: "demo-legacy-row",
      published: true,
      testimonial: "Sample demo project: Legacy."
    }
  ];

  const output = filterPublicEntityItems("BrandCollaboration", input);
  assert.deepEqual(output.map((item) => item._id), ["3"]);

  const clientDoc = normalizeDocForClient(
    { _id: "5", brandName: "Lumiere", published: true, isDemo: false, countryCode: "FR", city: "Paris" },
    "BrandCollaboration"
  );
  assert.equal(clientDoc.active, true);
  assert.equal(clientDoc.published, true);
  assert.equal(clientDoc.isPublished, true);
  assert.equal(clientDoc.country, "France");
  assert.equal(clientDoc.countryCode, "FR");
});
