function GroupsScreen({ groups, onOpen, onDelete, onNew }) {
  function handleDelete(group) {
    if (window.confirm(`Delete "${group.name}" and all its expenses?`)) {
      onDelete(group.id);
    }
  }

  return (
    <section>
      <h2>My Groups</h2>

      <ul id="groupList">
        {groups.map(group => (
          <li key={group.id}>
            <span>
              {group.name} — {group.members.length} members
            </span>
            <div className="actions">
              <button onClick={() => onOpen(group.id)}>Open</button>
              <button className="danger" onClick={() => handleDelete(group)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {groups.length === 0 && <p id="emptyGroups">No groups yet.</p>}

      <button className="full" onClick={onNew}>
        + New Group
      </button>
    </section>
  );
}

export default GroupsScreen;