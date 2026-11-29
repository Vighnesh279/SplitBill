const groupNameInput = document.getElementById("groupName");
const memberInput = document.getElementById("memberName");
const memberList = document.getElementById("memberList");
const emptyMembers = document.getElementById("emptyMembers");
const errorMessage = document.getElementById("errorMessage");

function renderMembers() {
  memberList.innerHTML = "";

  for (const member of group.members) {
    const item = document.createElement("li");
    item.textContent = member.name;
    memberList.appendChild(item);
  }

  emptyMembers.style.display = group.members.length === 0 ? "block" : "none";
}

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
});

document.getElementById("addMemberBtn").addEventListener("click", handleAddMember);

memberInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    handleAddMember();
  }
});

renderMembers();