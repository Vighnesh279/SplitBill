export const GROUPS_PATH = "/groups";
export const NEW_GROUP_PATH = "/new";

export function groupPath(id) {
  return "/groups/" + id;
}

export function settlementPath(id) {
  return "/groups/" + id + "/settlement";
}

// Where "/" should send the user: the last opened group, else the list, else Create Group
export function startPath(data) {
  if (data.groups.some(group => group.id === data.currentGroupId)) {
    return groupPath(data.currentGroupId);
  }
  if (data.groups.length > 0) {
    return GROUPS_PATH;
  }
  return NEW_GROUP_PATH;
}

// Reads a group id from the address. Only a plain whole number from 1 upwards counts,
// so "007", "1.5", "-1" and "abc" are all rejected.
export function parseGroupId(text) {
  return typeof text === "string" && /^[1-9][0-9]*$/.test(text) ? Number(text) : null;
}

// What follows /groups/:id in the address: nothing (Dashboard) or "settlement".
// Returns "dashboard", "settlement", or null for anything else.
export function groupScreenFor(rest) {
  const clean = (rest ?? "").replace(/\/+$/, "");

  if (clean === "") {
    return "dashboard";
  }
  if (clean === "settlement") {
    return "settlement";
  }
  return null;
}