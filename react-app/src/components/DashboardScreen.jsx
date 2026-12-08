function DashboardScreen({ group, onBack }) {
  return (
    <section>
      <h2>{group.name}</h2>

      <ul className="tags">
        {group.members.map(member => (
          <li key={member.id}>{member.name}</li>
        ))}
      </ul>

      <p>The dashboard is coming in the next step.</p>

      <button className="secondary" onClick={onBack}>
        My Groups
      </button>
    </section>
  );
}

export default DashboardScreen;