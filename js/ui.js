// ---------- Element references ----------
const groupsScreen = document.getElementById("groupsScreen");
const homeScreen = document.getElementById("homeScreen");
const dashboardScreen = document.getElementById("dashboardScreen");
const settlementScreen = document.getElementById("settlementScreen");

const groupList = document.getElementById("groupList");
const emptyGroups = document.getElementById("emptyGroups");

const groupNameInput = document.getElementById("groupName");
const memberInput = document.getElementById("memberName");
const memberList = document.getElementById("memberList");
const emptyMembers = document.getElementById("emptyMembers");
const errorMessage = document.getElementById("errorMessage");
const cancelCreateBtn = document.getElementById("cancelCreateBtn");

const dashboardTitle = document.getElementById("dashboardTitle");
const dashboardMembers = document.getElementById("dashboardMembers");
const totalAmount = document.getElementById("totalAmount");
const descriptionInput = document.getElementById("expenseDescription");
const amountInput = document.getElementById("expenseAmount");
const paidBySelect = document.getElementById("expensePaidBy");
const payerModeSelect = document.getElementById("payerMode");
const payerValues = document.getElementById("payerValues");
const payerHint = document.getElementById("payerHint");
const splitModeSelect = document.getElementById("splitMode");
const splitEqualBox = document.getElementById("splitEqualBox");
const splitValues = document.getElementById("splitValues");
const splitHint = document.getElementById("splitHint");

const participantList = document.getElementById("participantList");
const expenseError = document.getElementById("expenseError");
const expenseList = document.getElementById("expenseList");
const emptyExpenses = document.getElementById("emptyExpenses");
const expenseFormTitle = document.getElementById("expenseFormTitle");
const addExpenseBtn = document.getElementById("addExpenseBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// The id of the expense being edited, or null when the form is adding a new one
let editingExpenseId = null;

const balanceList = document.getElementById("balanceList");
const settlementList = document.getElementById("settlementList");
const emptySettlement = document.getElementById("emptySettlement");
const copyMessage = document.getElementById("copyMessage");

const dashMemberInput = document.getElementById("dashMemberName");
const dashMemberError = document.getElementById("dashMemberError");

// ---------- Helpers ----------
function formatMoney(value) {
  return "₹" + value.toLocaleString("en-IN");
}

// "Rahul", "Rahul ₹800", "Rahul 60%" or "Rahul ×2", depending on the mode
function describeEntries(entries, mode) {
  return entries
    .map(function (entry) {
      const name = getMemberName(group, entry.id);
      if (mode === "exact") {
        return name + " " + formatMoney(entry.value);
      }
      if (mode === "percent") {
        return name + " " + entry.value + "%";
      }
      if (mode === "shares") {
        return name + " ×" + entry.value;
      }
      return name;
    })
    .join(", ");
}

const screens = {
  groups: groupsScreen,
  home: homeScreen,
  dashboard: dashboardScreen,
  settlement: settlementScreen
};

function showScreen(name) {
  for (const key in screens) {
    screens[key].hidden = key !== name;
  }
  window.scrollTo(0, 0);
}

// ---------- My Groups screen ----------
function renderGroupList() {
  groupList.innerHTML = "";

  for (const item of appData.groups) {
    const row = document.createElement("li");

    const info = document.createElement("span");
    info.textContent = item.name + " — " + item.members.length + " members";

    const actions = document.createElement("div");
    actions.className = "actions";

    const openBtn = document.createElement("button");
    openBtn.textContent = "Open";
    openBtn.addEventListener("click", function () {
      openGroup(item.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger";
    deleteBtn.addEventListener("click", function () {
      handleDeleteGroup(item.id);
    });

    actions.appendChild(openBtn);
    actions.appendChild(deleteBtn);
    row.appendChild(info);
    row.appendChild(actions);
    groupList.appendChild(row);
  }

  emptyGroups.style.display = appData.groups.length === 0 ? "block" : "none";
}

function showGroups() {
  renderGroupList();
  showScreen("groups");
}

function openGroup(id) {
  const found = appData.groups.find(item => item.id === id);
  if (!found) {
    return;
  }

  group = found;
  appData.currentGroupId = id;
  saveData();
  openDashboard();
}

function handleDeleteGroup(id) {
  const target = appData.groups.find(item => item.id === id);
  if (!target) {
    return;
  }

  const sure = confirm('Delete "' + target.name + '" and all its expenses?');
  if (!sure) {
    return;
  }

  appData.groups = appData.groups.filter(item => item.id !== id);
  if (appData.currentGroupId === id) {
    appData.currentGroupId = null;
  }
  saveData();
  renderGroupList();
}

// ---------- Create Group screen ----------
function startNewGroup() {
  const newId = appData.groups.length > 0
    ? Math.max(...appData.groups.map(item => item.id)) + 1
    : 1;

  // A draft: it is only added to appData when "Create Group" is clicked
  group = { id: newId, name: "", members: [], expenses: [] };

  groupNameInput.value = "";
  memberInput.value = "";
  errorMessage.textContent = "";
  cancelCreateBtn.hidden = appData.groups.length === 0;

  renderMembers();
  showScreen("home");
}

// "Rahul, Priya" -> ["Rahul", "Priya"]. Spaces inside a name are kept.
function parseNames(text) {
  return text
    .split(/[,\n]/)
    .map(part => part.trim().replace(/\s+/g, " "))
    .filter(part => part !== "");
}

// Adds all the names in the text, or none if any of them is invalid
function addMembersToGroup(text) {
  const names = parseNames(text);

  if (names.length === 0) {
    return { success: false, error: "Name is required." };
  }

  const seen = [];
  for (const name of names) {
    if (name.length > 30) {
      return { success: false, error: '"' + name + '" is too long (maximum 30 characters).' };
    }

    const lower = name.toLowerCase();
    const exists =
      group.members.some(member => member.name.toLowerCase() === lower) ||
      seen.includes(lower);

    if (exists) {
      return { success: false, error: name + " already exists." };
    }
    seen.push(lower);
  }

  let nextId = group.members.length > 0
    ? Math.max(...group.members.map(m => m.id)) + 1
    : 1;

  for (const name of names) {
    group.members.push({ id: nextId, name: name });
    nextId++;
  }

  return { success: true };
}

function renderMembers() {
  memberList.innerHTML = "";

  for (const member of group.members) {
    const item = document.createElement("li");
    item.textContent = member.name;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.setAttribute("aria-label", "Remove " + member.name);
    removeBtn.addEventListener("click", function () {
      group.members = group.members.filter(m => m.id !== member.id);
      renderMembers();
    });

    item.appendChild(removeBtn);
    memberList.appendChild(item);
  }

  emptyMembers.style.display = group.members.length === 0 ? "block" : "none";
}

function handleAddMember() {
  const result = addMembersToGroup(memberInput.value);

  if (!result.success) {
    errorMessage.textContent = result.error;
    return;
  }

  errorMessage.textContent = "";
  memberInput.value = "";
  memberInput.focus();
  renderMembers();
}

function handleCreateGroup() {
  const name = groupNameInput.value.trim();

  if (name === "") {
    errorMessage.textContent = "Group name is required.";
    return;
  }
  if (group.members.length < 2) {
    errorMessage.textContent = "Add at least 2 members.";
    return;
  }

  group.name = name;
  appData.groups.push(group);
  appData.currentGroupId = group.id;
  saveData();

  errorMessage.textContent = "";
  openDashboard();
}

// ---------- Dashboard ----------
function renderDashboardMembers() {
  dashboardMembers.innerHTML = "";

  for (const member of group.members) {
    const item = document.createElement("li");
    item.textContent = member.name;

    const renameBtn = document.createElement("button");
    renameBtn.textContent = "✎";
    renameBtn.setAttribute("aria-label", "Rename " + member.name);
    renameBtn.addEventListener("click", function () {
      handleRenameMember(member);
    });

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.setAttribute("aria-label", "Remove " + member.name);
    removeBtn.addEventListener("click", function () {
      handleDashboardRemoveMember(member);
    });

    item.appendChild(renameBtn);
    item.appendChild(removeBtn);
    dashboardMembers.appendChild(item);
  }
}

function handleDashboardAddMember() {
  if (editingExpenseId !== null) {
    dashMemberError.textContent = "Save or cancel the expense edit first.";
    return;
  }
  const result = addMembersToGroup(dashMemberInput.value);

  if (!result.success) {
    dashMemberError.textContent = result.error;
    return;
  }

  saveData();
  dashMemberError.textContent = "";
  dashMemberInput.value = "";
  dashMemberInput.focus();
  renderDashboardMembers();
  renderExpenseFormOptions();
}

function handleDashboardRemoveMember(member) {
  if (editingExpenseId !== null) {
    dashMemberError.textContent = "Save or cancel the expense edit first.";
    return;
  }
  if (group.members.length <= 2) {
    dashMemberError.textContent = "A group needs at least 2 members.";
    return;
  }

  const usedInExpense = group.expenses.some(
    expense => expenseInvolves(expense, member.id)
  );

  if (usedInExpense) {
    dashMemberError.textContent =
      member.name + " is part of an expense. Delete those expenses first.";
    return;
  }

  if (!confirm("Remove " + member.name + " from this group?")) {
    return;
  }

  group.members = group.members.filter(m => m.id !== member.id);
  saveData();
  dashMemberError.textContent = "";
  renderDashboardMembers();
  renderExpenseFormOptions();
}

function handleRenameMember(member) {
  if (editingExpenseId !== null) {
    dashMemberError.textContent = "Save or cancel the expense edit first.";
    return;
  }
  const input = prompt("Rename " + member.name + " to:", member.name);
  if (input === null) {
    return; // cancelled
  }

  const newName = input.trim().replace(/\s+/g, " ");

  if (newName === "") {
    dashMemberError.textContent = "Name is required.";
    return;
  }
  if (newName.length > 30) {
    dashMemberError.textContent = "Name is too long (maximum 30 characters).";
    return;
  }

  // Duplicate check ignores the member being renamed
  const lower = newName.toLowerCase();
  const exists = group.members.some(
    m => m.id !== member.id && m.name.toLowerCase() === lower
  );
  if (exists) {
    dashMemberError.textContent = newName + " already exists.";
    return;
  }

  member.name = newName;
  saveData();

  dashMemberError.textContent = "";
  renderDashboardMembers();
  renderExpenseFormOptions();
  renderExpenses();
}

// One number box per member, for the exact / percentage / share modes
function renderPayerRows() {
  payerValues.innerHTML = "";

  for (const member of group.members) {
    const row = document.createElement("div");
    row.className = "value-row";

    const name = document.createElement("span");
    name.textContent = member.name;

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "any";
    input.dataset.memberId = member.id;
    input.setAttribute("aria-label", "Amount for " + member.name);
    input.addEventListener("input", updatePayerHint);

    row.appendChild(name);
    row.appendChild(input);
    payerValues.appendChild(row);
  }
}

// Reads the filled-in boxes. Blank or 0 means "this person did not pay".
function readPayerEntries() {
  const entries = [];

  for (const box of payerValues.querySelectorAll("input")) {
    const raw = box.value.trim();
    if (raw === "" || Number(raw) === 0) {
      continue;
    }
    entries.push({ id: Number(box.dataset.memberId), value: Number(raw) });
  }

  return entries;
}

// Shows the running total under the boxes
function updatePayerHint() {
  const mode = payerModeSelect.value;

  if (mode === "single") {
    payerHint.textContent = "";
    return;
  }

  const entries = readPayerEntries();
  const sum = entries.reduce((total, entry) => total + entry.value, 0);
  const rounded = Math.round(sum * 100) / 100;

  if (mode === "exact") {
    const amount = parseFloat(amountInput.value);
    payerHint.textContent = Number.isNaN(amount)
      ? "Entered: " + formatMoney(rounded)
      : "Entered: " + formatMoney(rounded) + " of " + formatMoney(amount);
  } else if (mode === "percent") {
    payerHint.textContent = "Entered: " + rounded + "% of 100%";
  } else {
    payerHint.textContent =
      "Total shares: " + rounded + ". Leave blank for anyone who did not pay.";
  }
}

// Shows the dropdown for "One person", or the number boxes for the other modes
function updatePayerView() {
  const mode = payerModeSelect.value;
  const single = mode === "single";

  paidBySelect.hidden = !single;
  payerValues.hidden = single;

  const placeholder = mode === "exact" ? "₹" : mode === "percent" ? "%" : "shares";
  for (const box of payerValues.querySelectorAll("input")) {
    box.placeholder = placeholder;
  }

  updatePayerHint();
}

// One number box per member, for the exact / percentage / share modes
function renderSplitRows() {
  splitValues.innerHTML = "";

  for (const member of group.members) {
    const row = document.createElement("div");
    row.className = "value-row";

    const name = document.createElement("span");
    name.textContent = member.name;

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "any";
    input.dataset.memberId = member.id;
    input.setAttribute("aria-label", "Share for " + member.name);
    input.addEventListener("input", updateSplitHint);

    row.appendChild(name);
    row.appendChild(input);
    splitValues.appendChild(row);
  }
}

// Reads the filled-in boxes. Blank or 0 means "this person is not part of it".
function readSplitEntries() {
  const entries = [];

  for (const box of splitValues.querySelectorAll("input")) {
    const raw = box.value.trim();
    if (raw === "" || Number(raw) === 0) {
      continue;
    }
    entries.push({ id: Number(box.dataset.memberId), value: Number(raw) });
  }

  return entries;
}

// Shows the running total under the boxes
function updateSplitHint() {
  const mode = splitModeSelect.value;

  if (mode === "equal") {
    splitHint.textContent = "";
    return;
  }

  const entries = readSplitEntries();
  const sum = entries.reduce((total, entry) => total + entry.value, 0);
  const rounded = Math.round(sum * 100) / 100;

  if (mode === "exact") {
    const amount = parseFloat(amountInput.value);
    splitHint.textContent = Number.isNaN(amount)
      ? "Entered: " + formatMoney(rounded)
      : "Entered: " + formatMoney(rounded) + " of " + formatMoney(amount);
  } else if (mode === "percent") {
    splitHint.textContent = "Entered: " + rounded + "% of 100%";
  } else {
    splitHint.textContent =
      "Total shares: " + rounded + ". Leave blank for anyone who is not part of it.";
  }
}

// Shows the tick boxes for "Equally", or the number boxes for the other modes
function updateSplitView() {
  const mode = splitModeSelect.value;
  const equal = mode === "equal";

  splitEqualBox.hidden = !equal;
  splitValues.hidden = equal;

  const placeholder = mode === "exact" ? "₹" : mode === "percent" ? "%" : "shares";
  for (const box of splitValues.querySelectorAll("input")) {
    box.placeholder = placeholder;
  }

  updateSplitHint();
}

function renderExpenseFormOptions() {
  // "Paid by" dropdown (the value is the member id)
  paidBySelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select payer";
  paidBySelect.appendChild(placeholder);

  for (const member of group.members) {
    const option = document.createElement("option");
    option.value = member.id;
    option.textContent = member.name;
    paidBySelect.appendChild(option);
  }

  // Participant checkboxes (all ticked by default)
  participantList.innerHTML = "";

  for (const member of group.members) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = member.id;
    checkbox.checked = true;

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + member.name));
    participantList.appendChild(label);
    participantList.appendChild(document.createElement("br"));
  }
  renderPayerRows();
  updatePayerView();
  renderSplitRows();
  updateSplitView();
}

function renderDashboard() {
  dashboardTitle.textContent = group.name;

  let total = 0;
  for (const expense of group.expenses) {
    total += expense.amount;
  }
  totalAmount.textContent = formatMoney(total);
}

function renderExpenses() {
  expenseList.innerHTML = "";

  for (const expense of group.expenses) {
    const payer = describeEntries(expense.payers, expense.payerMode);
    const people = describeEntries(expense.splits, expense.splitMode);

    const item = document.createElement("li");
    if (expense.id === editingExpenseId) {
      item.className = "editing";
    }
    item.textContent =
      expense.description + " — " + formatMoney(expense.amount) +
      " (paid by " + payer + ", split between " + people + ") ";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "edit";
    editBtn.addEventListener("click", function () {
      startEditExpense(expense);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function () {
      deleteExpense(group, expense.id);
      saveData();

      if (editingExpenseId === expense.id) {
        resetExpenseForm(); // also redraws the list
      } else {
        renderExpenses();
      }
    });

    item.appendChild(editBtn);
    item.appendChild(deleteBtn);
    expenseList.appendChild(item);
  }

  emptyExpenses.style.display = group.expenses.length === 0 ? "block" : "none";
  renderDashboard();
}

// Fills the form with an existing expense and switches it to edit mode
function startEditExpense(expense) {
  editingExpenseId = expense.id;

  descriptionInput.value = expense.description;
  amountInput.value = expense.amount;

  // Paid by
  payerModeSelect.value = expense.payerMode;
  paidBySelect.value =
    expense.payerMode === "single" ? String(expense.payers[0].id) : "";

  for (const box of payerValues.querySelectorAll("input")) {
    const found = expense.payers.find(entry => entry.id === Number(box.dataset.memberId));
    box.value = found && found.value !== undefined ? found.value : "";
  }
  updatePayerView();

  // Split between
  splitModeSelect.value = expense.splitMode;

  const boxes = participantList.querySelectorAll("input[type='checkbox']");
  for (const box of boxes) {
    box.checked =
      expense.splitMode === "equal"
        ? expense.splits.some(entry => entry.id === Number(box.value))
        : true;
  }

  for (const box of splitValues.querySelectorAll("input")) {
    const found = expense.splits.find(entry => entry.id === Number(box.dataset.memberId));
    box.value = found && found.value !== undefined ? found.value : "";
  }
  updateSplitView();

  expenseFormTitle.textContent = "Edit Expense";
  addExpenseBtn.textContent = "Save Changes";
  cancelEditBtn.hidden = false;
  expenseError.textContent = "";

  renderExpenses(); // highlights the row being edited
  expenseFormTitle.scrollIntoView({ behavior: "smooth" });
}

// Puts the form back to "Add Expense" with empty fields
function resetExpenseForm() {
  editingExpenseId = null;

  descriptionInput.value = "";
  amountInput.value = "";
  expenseError.textContent = "";

  expenseFormTitle.textContent = "Add Expense";
  addExpenseBtn.textContent = "Add Expense";
  cancelEditBtn.hidden = true;
  payerModeSelect.value = "single";
  splitModeSelect.value = "equal";

  renderExpenseFormOptions(); // empty payer, everyone ticked
  renderExpenses();
}

function openDashboard() {
  resetExpenseForm(); // also cancels an edit left over from another group
  dashMemberInput.value = "";
  dashMemberError.textContent = "";

  renderDashboardMembers();
  showScreen("dashboard");
}

function handleAddExpense() {
  const checked = participantList.querySelectorAll("input:checked");
  const participants = Array.from(checked).map(box => Number(box.value));

  const payerMode = payerModeSelect.value;
  let payers;
  if (payerMode === "single") {
    payers = paidBySelect.value === "" ? [] : [{ id: Number(paidBySelect.value) }];
  } else {
    payers = readPayerEntries();
  }

  const splitMode = splitModeSelect.value;
  const splits = splitMode === "equal"
    ? participants.map(id => ({ id: id }))
    : readSplitEntries();

  const data = {
    description: descriptionInput.value,
    amount: parseFloat(amountInput.value),
    payerMode: payerMode,
    payers: payers,
    splitMode: splitMode,
    splits: splits
  };

  const result = editingExpenseId !== null
    ? updateExpense(group, editingExpenseId, data)
    : addExpense(group, data);

  if (!result.success) {
    expenseError.textContent = result.error;
    return;
  }

  saveData();
  resetExpenseForm();
}

// ---------- Settlement ----------
function renderSettlement() {
  const balances = calculateBalances(group);

  balanceList.innerHTML = "";
  for (const id in balances) {
    const name = getMemberName(group, id);
    const value = balances[id];
    const item = document.createElement("li");

    if (value > 0) {
      item.textContent = name + " gets back " + formatMoney(value);
    } else if (value < 0) {
      item.textContent = name + " owes " + formatMoney(-value);
    } else {
      item.textContent = name + " is settled";
    }
    balanceList.appendChild(item);
  }

  const transfers = calculateSettlements(balances);
  settlementList.innerHTML = "";

  for (const transfer of transfers) {
    const item = document.createElement("li");
    item.textContent =
      getMemberName(group, transfer.from) + " pays " +
      getMemberName(group, transfer.to) + " " + formatMoney(transfer.amount);
    settlementList.appendChild(item);
  }

  emptySettlement.style.display = transfers.length === 0 ? "block" : "none";
  copyMessage.textContent = "";
}

// The settlement as plain text, for pasting into a chat
function buildSettlementText() {
  const transfers = calculateSettlements(calculateBalances(group));
  const lines = ["SplitBill: " + group.name, ""];

  if (transfers.length === 0) {
    lines.push("All settled up!");
  } else {
    for (const transfer of transfers) {
      lines.push(
        getMemberName(group, transfer.from) + " pays " +
        getMemberName(group, transfer.to) + " " + formatMoney(transfer.amount)
      );
    }
  }

  return lines.join("\n");
}

// Returns true if the text was copied. Uses the modern clipboard API,
// and falls back to an older method if the browser blocks it.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // fall through to the fallback
  }

  try {
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(box);
    return ok;
  } catch (error) {
    return false;
  }
}

// ---------- Events ----------
document.getElementById("addMemberBtn").addEventListener("click", handleAddMember);
document.getElementById("dashAddMemberBtn").addEventListener("click", handleDashboardAddMember);

document.getElementById("copySettlementBtn").addEventListener("click", async function () {
  const ok = await copyText(buildSettlementText());
  copyMessage.textContent = ok ? "Copied!" : "Could not copy. Please select the text manually.";

  setTimeout(function () {
    copyMessage.textContent = "";
  }, 2500);
});

dashMemberInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    handleDashboardAddMember();
  }
});

memberInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    handleAddMember();
  }
});

document.getElementById("createGroupBtn").addEventListener("click", handleCreateGroup);
cancelCreateBtn.addEventListener("click", showGroups);
document.getElementById("newGroupBtn").addEventListener("click", startNewGroup);
document.getElementById("myGroupsBtn").addEventListener("click", showGroups);
document.getElementById("addExpenseBtn").addEventListener("click", handleAddExpense);
cancelEditBtn.addEventListener("click", resetExpenseForm);

document.getElementById("viewSettlementBtn").addEventListener("click", function () {
  renderSettlement();
  showScreen("settlement");
});

document.getElementById("backBtn").addEventListener("click", function () {
  showScreen("dashboard");
});

payerModeSelect.addEventListener("change", updatePayerView);
amountInput.addEventListener("input", updatePayerHint);
splitModeSelect.addEventListener("change", updateSplitView);
amountInput.addEventListener("input", updateSplitHint);

// ---------- First draw ----------
loadData();

const current = appData.groups.find(item => item.id === appData.currentGroupId);

if (current) {
  group = current;
  openDashboard();
} else if (appData.groups.length > 0) {
  showGroups();
} else {
  startNewGroup();
}