import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULT_OFFER_ID, OFFERS, offerById } from "../src/lib/offers.ts";

test("the only customer prices are film 299 and album 599", () => {
  assert.deepEqual(
    OFFERS.map((offer) => [offer.id, offer.shekel]),
    [
      ["film", 299],
      ["album", 599],
    ],
  );
  const prices: number[] = OFFERS.map((offer) => offer.shekel);
  assert.equal(prices.includes(899), false);
  assert.equal(DEFAULT_OFFER_ID, "album");
  const album = offerById("album");
  assert.equal(album.pages, 24);
  assert.equal(album.shippingIsraelIncluded, true);
  assert.equal(offerById("film").shippingIsraelIncluded, false);
  assert.equal(offerById("missing").id, "album");
});
