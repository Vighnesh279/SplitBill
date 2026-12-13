import { Link } from "react-router";
import { groupPath, NEW_GROUP_PATH } from "../paths.js";

function GroupsScreen({ groups, onDelete }) {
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
              <Link className="button" to={groupPath(group.id)}>
                Open
              </Link>
              <button className="danger" onClick={() => handleDelete(group)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {groups.length === 0 && <p id="emptyGroups">No groups yet.</p>}

      <Link className="button full" to={NEW_GROUP_PATH}>
        + New Group
      </Link>
    </section>
  );
}

export default GroupsScreen;