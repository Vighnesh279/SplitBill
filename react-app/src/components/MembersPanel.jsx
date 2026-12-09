import { useState } from "react";
import {
  addMembers,
  renameMember,
  checkRemoveMember,
  removeMember
} from "../logic/logic.js";

function MembersPanel({ group, locked, onChange }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  // While an expense is being edited, member changes are blocked
  function isLocked() {
    if (locked) {
      setError("Save or cancel the expense edit first.");
    }
    return locked;
  }

  function handleAdd() {
    if (isLocked()) {
      return;
    }

    const result = addMembers(group, text);
    if (!result.success) {
      setError(result.error);
      return;
    }

    onChange(result.group);
    setText("");
    setError("");
  }

  function handleRename(member) {
    if (isLocked()) {
      return;
    }

    const input = window.prompt(`Rename ${member.name} to:`, member.name);
    if (input === null) {
      return; // cancelled
    }

    const result = renameMember(group, member.id, input);
    if (!result.success) {
      setError(result.error);
      return;
    }

    onChange(result.group);
    setError("");
  }

  function handleRemove(member) {
    if (isLocked()) {
      return;
    }

    const check = checkRemoveMember(group, member.id);
    if (!check.success) {
      setError(check.error);
      return;
    }

    if (!window.confirm(`Remove ${member.name} from this group?`)) {
      return;
    }

    onChange(removeMember(group, member.id).group);
    setError("");
  }

  return (
    <>
      <ul id="dashboardMembers" className="tags">
        {group.members.map(member => (
          <li key={member.id}>
            {member.name}
            <button
              aria-label={"Rename " + member.name}
              onClick={() => handleRename(member)}
            >
              ✎
            </button>
            <button
              aria-label={"Remove " + member.name}
              onClick={() => handleRemove(member)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <label htmlFor="dashMemberName">Add members</label>
      <div className="row">
        <input
          type="text"
          id="dashMemberName"
          placeholder="e.g. Neha, Karan"
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter") {
              handleAdd();
            }
          }}
        />
        <button onClick={handleAdd}>Add</button>
      </div>
      <p id="dashMemberError">{error}</p>
    </>
  );
}

export default MembersPanel;