// A tiny test runner: describe() starts a group, test() runs one check.

const suites = [];
let currentSuite = null;

function describe(name) {
  currentSuite = { name: name, tests: [] };
  suites.push(currentSuite);
}

function test(name, fn) {
  try {
    fn();
    currentSuite.tests.push({ name: name, ok: true });
  } catch (error) {
    currentSuite.tests.push({ name: name, ok: false, message: error.message });
  }
}

function assertEqual(actual, expected) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error("Expected " + b + " but got " + a);
  }
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message || "Expected true but got false");
  }
}

// result must be { success: false, error }, and the error must contain the given text
function assertFails(result, textInError) {
  if (result.success !== false) {
    throw new Error("Expected a failure, but it succeeded");
  }
  if (textInError !== undefined && !result.error.includes(textInError)) {
    throw new Error('Expected the error to include "' + textInError + '" but got "' + result.error + '"');
  }
}

function renderResults() {
  const root = document.getElementById("results");
  let passed = 0;
  let total = 0;

  for (const suite of suites) {
    const heading = document.createElement("h2");
    heading.textContent = suite.name;
    root.appendChild(heading);

    const list = document.createElement("ul");
    for (const t of suite.tests) {
      total++;
      if (t.ok) {
        passed++;
      }
      const item = document.createElement("li");
      item.className = t.ok ? "pass" : "fail";
      item.textContent = (t.ok ? "✓ " : "✗ ") + t.name + (t.ok ? "" : " — " + t.message);
      list.appendChild(item);
    }
    root.appendChild(list);
  }

  const summary = document.getElementById("summary");
  summary.textContent = passed + " of " + total + " tests passed" + (passed === total ? " ✓" : " ✗");
  summary.className = passed === total ? "pass" : "fail";
  document.title = (passed === total ? "✓ " : "✗ ") + "SplitBill tests";
}