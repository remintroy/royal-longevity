import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BookableService } from "../components/inner/online-booking/api";
import {
  isParallelPackage,
  isSequentialPackage,
} from "../components/inner/online-booking/online-booking-types";

function serviceWith(type: string | null): BookableService {
  return {
    id: 1,
    title: "Package",
    category_id: 1,
    price_min: 100,
    price_max: 100,
    composite_details: type === null ? null : { type },
  };
}

describe("booking package types", () => {
  it("treats parallel composites as one 'any team member' booking", () => {
    assert.equal(isParallelPackage(serviceWith("parallel")), true);
    assert.equal(isSequentialPackage(serviceWith("parallel")), false);
  });

  it("keeps sequential composites out of the online form", () => {
    assert.equal(isSequentialPackage(serviceWith("sequential_multi")), true);
    assert.equal(isParallelPackage(serviceWith("sequential_multi")), false);
  });

  it("leaves ordinary services bookable as before", () => {
    assert.equal(isParallelPackage(serviceWith(null)), false);
    assert.equal(isSequentialPackage(serviceWith(null)), false);
  });
});
