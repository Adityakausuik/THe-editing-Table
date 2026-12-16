import test from "node:test";
import assert from "node:assert/strict";
import {
  getCountryByCode,
  getCountryCoordinates,
  getCountryNameByCode,
  getFlagEmoji,
  resolveCountryIsoCode
} from "./countries.js";

test("resolveCountryIsoCode handles ISO codes, aliases, world countries, and major cities", () => {
  assert.equal(resolveCountryIsoCode("UK"), "GB");
  assert.equal(resolveCountryIsoCode("", "United States of America"), "US");
  assert.equal(resolveCountryIsoCode("", "South Korea"), "KR");
  assert.equal(resolveCountryIsoCode("", "Portugal"), "PT");
  assert.equal(resolveCountryIsoCode("", "", "Paris"), "FR");
  assert.equal(resolveCountryIsoCode("", "", "Mumbai"), "IN");
  assert.equal(resolveCountryIsoCode("", "Dubai, UAE"), "AE");
});

test("getCountryNameByCode, getCountryByCode, getFlagEmoji, and getCountryCoordinates return accurate metadata", () => {
  assert.equal(getCountryNameByCode("PT"), "Portugal");
  assert.equal(getCountryNameByCode("FR"), "France");
  assert.equal(getCountryByCode("DE")?.name, "Germany");
  assert.equal(getFlagEmoji("PT"), "🇵🇹");
  const portugalCoords = getCountryCoordinates("PT");
  assert.ok(portugalCoords && Number.isFinite(portugalCoords.lat) && Number.isFinite(portugalCoords.lon));
});
