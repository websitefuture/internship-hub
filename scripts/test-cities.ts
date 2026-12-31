import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "../src/app/api/geocode/route";
import { suggestCities } from "../src/lib/citySearch";
import type { GeoResult } from "../src/lib/types";

async function search(q: string, mode?: "suggest" | "lookup") {
  const url = new URL("https://localhost/api/geocode");
  url.searchParams.set("q", q);
  if (mode) url.searchParams.set("mode", mode);
  const response = await GET(new Request(url));
  assert.equal(response.status, 200);
  return (await response.json()).results as GeoResult[];
}

test("a city first, with or without punctuation, partial state or state code", () => {
  for (const term of ["Aus", "Austin", "austin   TEXAS", "Austin Te", "Austin, TX", "austin tx", "Austin Texas USA"]) {
    const [place] = suggestCities(term);
    assert.equal(place?.label, "Austin, Texas", term);
    assert.equal(place.fullLabel, place.label);
    assert.equal(place.town, place.label);
    assert.equal(place.countryCode, "us");
    assert.ok(Math.abs(place.lat - 30.267) < 0.01 && Math.abs(place.lng + 97.743) < 0.01);
  }
});

test("spelling suggestions keep the correct city center and never change the requested state", () => {
  for (const term of ["Phila", "Philadelphia", "philidepliphia", "philidepliphia pa", "Philadelpiha", "Philly"]) {
    const [place] = suggestCities(term);
    assert.equal(place?.label, "Philadelphia, Pennsylvania", term);
    assert.ok(Math.abs(place.lat - 39.952) < 0.01 && Math.abs(place.lng + 75.164) < 0.01);
  }
  assert.equal(suggestCities("philidepliphia MS")[0]?.label, "Philadelphia, Mississippi");
  assert.deepEqual(suggestCities("Austin, Georgia"), []);
});

test("a specific region wins, including small towns and multiword names", () => {
  for (const [term, expected] of [
    ["Austin MN", "Austin, Minnesota"], ["Portland Maine", "Portland, Maine"],
    ["Hays Texas", "Hays, Texas"], ["Raleigh North Carolina", "Raleigh, North Carolina"],
    ["New York City", "New York, New York"], ["Kansas City KS", "Kansas City, Kansas"],
    ["San Francisco CA", "San Francisco, California"], ["St Louis MO", "St. Louis, Missouri"],
    ["Washington, D.C.", "Washington, District of Columbia"], ["Paris TX", "Paris, Texas"],
  ]) {
    assert.equal(suggestCities(term)[0]?.label, expected, term);
  }
});

test("international cities, accents and duplicate names", () => {
  assert.equal(suggestCities("London")[0]?.label, "London, United Kingdom");
  assert.equal(suggestCities("Toronto Canada")[0]?.countryCode, "ca");
  assert.equal(suggestCities("Paris France")[0]?.label, "Paris, France");
  assert.equal(suggestCities("Sao Paulo Brazil")[0]?.label, "São Paulo, Brazil");
  const names = suggestCities("Springfield").map((g) => g.label);
  assert.ok(names.length > 1);
  assert.equal(new Set(names).size, names.length);
});

test("autocomplete stays local, even for missing names and partial street addresses", async (t) => {
  const service = t.mock.method(globalThis, "fetch", () => { throw new Error("offline"); });
  for (const term of ["", "A", "zzzzzzzz", "Austin County", "1600 Pennsylvania Ave NW", "a".repeat(250)]) {
    assert.deepEqual(await search(term, "suggest"), [], term);
  }
  assert.equal((await search("Austin Texas"))[0]?.town, "Austin, Texas");
  assert.equal((await search("philidepliphia", "suggest"))[0]?.town, "Philadelphia, Pennsylvania");
  assert.equal(service.mock.callCount(), 0);
});

test("a submitted address keeps street detail in the list and passes its town to job search", async (t) => {
  const address = "1600 Pennsylvania Avenue NW, Washington, DC";
  const service = t.mock.method(globalThis, "fetch", (url: string) => {
    assert.equal(new URL(url).searchParams.get("q"), address);
    return Response.json([
      { display_name: "Washington, DC, USA", name: "Washington", addresstype: "city", lat: "38.89", lon: "-77.03" },
      {
        display_name: "The White House, 1600, Pennsylvania Avenue NW, Washington, DC, USA",
        name: "The White House", addresstype: "building", lat: "38.8977", lon: "-77.0365",
        address: { city: "Washington", state: "District of Columbia", country_code: "US", house_number: "1600" },
      },
    ]);
  });
  const [house] = await search(address, "lookup");
  assert.match(house.fullLabel, /1600, Pennsylvania/);
  assert.equal(house.countryCode, "us");
  assert.equal(house.town, "Washington, District of Columbia");
  assert.deepEqual([house.lat, house.lng], [38.8977, -77.0365]);
  assert.equal(service.mock.callCount(), 1);
});
