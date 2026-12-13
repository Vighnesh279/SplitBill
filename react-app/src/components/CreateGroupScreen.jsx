import { useState } from "react";
import { addMembers, checkNewGroup } from "../logic/logic.js";
import { Link } from "react-router";
import { GROUPS_PATH } from "../paths.js";

function CreateGroupScreen({ nextGroupId, canCancel, onCreate }) {
  const [groupName, setGroupName] = useState("");
  const [memberText, setMemberText] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({
    id: nextGroupId,
    name: "",
    members: [],
    expenses: []
  });

  function handleAddMember() {
    const result = addMembers(draft, memberText);

    if (!result.success) {
      setError(result.error);
      return;
    }

    setDraft(result.group);
    setMemberText("");
    setError("");
  }

  function handleRemoveMember(memberId) {
    setDraft(current => ({
      ...current,
      members: current.members.filter(member => member.id !== memberId)
    }));
  }

  function handleCreate() {
    const check = checkNewGroup(draft, groupName);

    if (!check.success) {
      setError(check.error);
      return;
    }

    onCreate({ ...draft, name: groupName.trim() });
  }

  function handleMemberKeyDown(event) {
    if (event.key === "Enter") {
      handleAddMember();
    }
  }

  return (
    <section>
      <h2>Create Group</h2>

      <label htmlFor="groupName">Group name</label>
      <input
        type="text"
        id="groupName"
        placeholder="e.g. Goa Trip"
        value={groupName}
        onChange={event => setGroupName(event.target.value)}
      />

      <label htmlFor="memberName">Add member</label>
      <div className="row">
        <input
          type="text"
          id="memberName"
          placeholder="e.g. Rahul, Priya, Amit"
          value={memberText}
          onChange={event => setMemberText(event.target.value)}
          onKeyDown={handleMemberKeyDown}
        />
        <button onClick={handleAddMember}>Add Member</button>
      </div>

      <h3>Members</h3>
      <ul id="memberList" className="tags">
        {draft.members.map(member => (
          <li key={member.id}>
            {member.name}
            <button
              aria-label={"Remove " + member.name}
              onClick={() => handleRemoveMember(member.id)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {draft.members.length === 0 && <p id="emptyMembers">No members yet.</p>}

      <p id="errorMessage">{error}</p>

      <button className="full" onClick={handleCreate}>
        Create Group
      </button>
      {canCancel && (
        <Link className="button full secondary" to={GROUPS_PATH}>
          Cancel
        </Link>
      )}
    </section>
  );
}

export default CreateGroupScreen;