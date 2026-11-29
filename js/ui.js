// ---------- Element references ----------
const groupNameInput = document.getElementById("groupName");
const memberInput = document.getElementById("memberName");
const memberList = document.getElementById("memberList");
const emptyMembers = document.getElementById("emptyMembers");
const errorMessage = document.getElementById("errorMessage");

const dashboardTitle = document.getElementById("dashboardTitle");
const totalAmount = document.getElementById("totalAmount");
const descriptionInput = document.getElementById("expenseDescription");
const amountInput = document.getElementById("expenseAmount");
const paidBySelect = document.getElementById("expensePaidBy");
const participantList = document.getElementById("participantList");
const expenseError = document.getElementById("expenseError");
const expenseList = document.getElementById("expenseList");
const emptyExpenses = document.getElementById("emptyExpenses");

// ---------- Helpers ----------
function formatMoney(value) {
  return "₹" + value.toLocaleString("en-IN");
}

// ---------- Rendering ----------
function renderMembers() {
  memberList.innerHTML = "";

  for (const member of group.members) {
    const item = document.createElement("li");
    item.textContent = member.name;
    memberList.appendChild(item);
  }

  emptyMembers.style.display = group.members.length === 0 ? "block" : "none";

  renderExpenseFormOptions();
}

function renderExpenseFormOptions() {
  // "Paid by" dropdown (keep the current choice if it still exists)
  const previous = paidBySelect.value;
  paidBySelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select payer";
  paidBySelect.appendChild(placeholder);

  for (const member of group.members) {
    const option = document.createElement("option");
    option.value = member.name;
    option.textContent = member.name;
    paidBySelect.appendChild(option);
  }
  paidBySelect.value = previous;

  // Participant checkboxes (all ticked by default)
  participantList.innerHTML = "";

  for (const member of group.members) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = member.name;
    checkbox.checked = true;

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + member.name));
    participantList.appendChild(label);
    participantList.appendChild(document.createElement("br"));
  }
}

function renderDashboard() {
  dashboardTitle.textContent = group.name !== "" ? group.name : "Dashboard";

  let total = 0;
  for (const expense of group.expenses) {
    total += expense.amount;
  }
  totalAmount.textContent = formatMoney(total);
}

function renderExpenses() {
  expenseList.innerHTML = "";

  for (const expense of group.expenses) {
    const item = document.createElement("li");
    item.textContent =
      expense.description + " — " + formatMoney(expense.amount) +
      " (paid by " + expense.paidBy + ", split between " +
      expense.splitBetween.join(", ") + ") ";

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function () {
      deleteExpense(group, expense.id);
      renderExpenses();
    });

    item.appendChild(deleteBtn);
    expenseList.appendChild(item);
  }

  emptyExpenses.style.display = group.expenses.length === 0 ? "block" : "none";
  renderDashboard();
}

// ---------- Members ----------
function handleAddMember() {
  const name = memberInput.value.trim();

  if (name === "") {
    errorMessage.textContent = "Name is required.";
    return;
  }

  const duplicate = group.members.some(
    member => member.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    errorMessage.textContent = "Member already exists.";
    return;
  }

  const newId = group.members.length > 0
    ? Math.max(...group.members.map(m => m.id)) + 1
    : 1;
  group.members.push({ id: newId, name: name });

  errorMessage.textContent = "";
  memberInput.value = "";
  memberInput.focus();
  renderMembers();
}

groupNameInput.addEventListener("input", function () {
  group.name = groupNameInput.value.trim();
  renderDashboard();
});

document.getElementById("addMemberBtn").addEventListener("click", handleAddMember);

memberInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    handleAddMember();
  }
});

// ---------- Expenses ----------
function handleAddExpense() {
  const checked = participantList.querySelectorAll("input:checked");
  const participants = Array.from(checked).map(box => box.value);

  const result = addExpense(group, {
    description: descriptionInput.value,
    amount: parseFloat(amountInput.value),
    paidBy: paidBySelect.value,
    splitBetween: participants
  });

  if (!result.success) {
    expenseError.textContent = result.error;
    return;
  }

  expenseError.textContent = "";
  descriptionInput.value = "";
  amountInput.value = "";
  paidBySelect.value = "";
  renderExpenseFormOptions();
  renderExpenses();
}

document.getElementById("addExpenseBtn").addEventListener("click", handleAddExpense);

// ---------- First draw ----------
renderMembers();
renderExpenses();