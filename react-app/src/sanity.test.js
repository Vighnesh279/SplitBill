import { describe, test, expect } from "vitest";

describe("Test setup", function () {
  test("the test runner works", function () {
    expect(1 + 1).toBe(2);
  });

  test("money in paise adds up", function () {
    expect(Math.round(19.99 * 100)).toBe(1999);
  });
});