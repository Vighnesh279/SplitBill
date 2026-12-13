import { describe, test, expect } from "vitest";
import {
  groupPath,
  settlementPath,
  startPath,
  parseGroupId,
  groupScreenFor,
  GROUPS_PATH,
  NEW_GROUP_PATH
} from "./paths.js";

describe("Building addresses", function () {
  test("a group and its settlement", function () {
    expect(groupPath(3)).toBe("/groups/3");
    expect(settlementPath(3)).toBe("/groups/3/settlement");
  });
});

describe("Where the app starts (startPath)", function () {
  const groups = [{ id: 1 }, { id: 2 }];

  test("the last opened group, when it exists", function () {
    expect(startPath({ groups: groups, currentGroupId: 2 })).toBe("/groups/2");
  });

  test("the list, when there are groups but no valid current one", function () {
    expect(startPath({ groups: groups, currentGroupId: null })).toBe(GROUPS_PATH);
    expect(startPath({ groups: groups, currentGroupId: 99 })).toBe(GROUPS_PATH);
  });

  test("Create Group, when there are no groups", function () {
    expect(startPath({ groups: [], currentGroupId: null })).toBe(NEW_GROUP_PATH);
  });
});

describe("Reading a group id from the address (parseGroupId)", function () {
  test("whole numbers from 1 upwards are accepted", function () {
    expect(parseGroupId("1")).toBe(1);
    expect(parseGroupId("42")).toBe(42);
  });

  test("anything else is rejected", function () {
    for (const bad of ["0", "007", "1.5", "-1", "abc", "1a", "", " 1", undefined, null]) {
      expect(parseGroupId(bad)).toBeNull();
    }
  });
});

describe("Which screen of a group (groupScreenFor)", function () {
  test("nothing after the id means the Dashboard", function () {
    expect(groupScreenFor(undefined)).toBe("dashboard");
    expect(groupScreenFor("")).toBe("dashboard");
    expect(groupScreenFor("/")).toBe("dashboard");
  });

  test("settlement, with or without a trailing slash", function () {
    expect(groupScreenFor("settlement")).toBe("settlement");
    expect(groupScreenFor("settlement/")).toBe("settlement");
  });

  test("anything else is not a screen", function () {
    expect(groupScreenFor("other")).toBeNull();
    expect(groupScreenFor("settlement/extra")).toBeNull();
  });
});