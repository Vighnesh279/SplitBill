// Freezes an object and everything inside it. In a module (strict mode),
// any attempt to change a frozen object throws an error.
export function deepFreeze(value) {
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    const inner = value[key];
    if (typeof inner === "object" && inner !== null && !Object.isFrozen(inner)) {
      deepFreeze(inner);
    }
  }
  return value;
}