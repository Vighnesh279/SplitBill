// One number box per member. Used for BOTH the payers and the split.
function ValueRows({ members, values, placeholder, ariaPrefix, onChange }) {
  return (
    <>
      {members.map(member => (
        <div className="value-row" key={member.id}>
          <span>{member.name}</span>
          <input
            type="number"
            min="0"
            step="any"
            placeholder={placeholder}
            aria-label={ariaPrefix + " " + member.name}
            value={values[member.id] ?? ""}
            onChange={event => onChange(member.id, event.target.value)}
          />
        </div>
      ))}
    </>
  );
}

export default ValueRows;