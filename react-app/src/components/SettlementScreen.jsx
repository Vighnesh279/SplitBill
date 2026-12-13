import { useState, useEffect } from "react";
import { calculateBalances, calculateSettlements, getMemberName } from "../logic/logic.js";
import { describeBalance, formatMoney, buildSettlementText } from "../format.js";
import { copyText } from "../clipboard.js";
import { Link } from "react-router";
import { groupPath } from "../paths.js";

function SettlementScreen({ group }) {  
  // Worked out on every draw, never stored
  const balances = calculateBalances(group);
  const transfers = calculateSettlements(balances);

  // An object, so every click is a new notice and the timer restarts
  const [notice, setNotice] = useState(null);

  // Remove the message after 2.5 seconds. The returned function is the cleanup:
  // React runs it if the notice changes or this screen closes before the time is up.
  useEffect(function () {
    if (notice === null) {
      return;
    }
    const timer = setTimeout(function () {
      setNotice(null);
    }, 2500);
    return function () {
      clearTimeout(timer);
    };
  }, [notice]);

  async function handleCopy() {
    const ok = await copyText(buildSettlementText(group));
    setNotice({
      text: ok ? "Copied!" : "Could not copy. Please select the text manually."
    });
  }

  return (
    <section>
      <Link className="button secondary" to={groupPath(group.id)}>
        ← Back
      </Link>

      <h2>Balances</h2>
      <ul id="balanceList">
        {group.members.map(member => (
          <li key={member.id}>{describeBalance(member.name, balances[member.id])}</li>
        ))}
      </ul>

      <h2>Settlement</h2>
      <ul id="settlementList">
        {transfers.map(transfer => (
          <li key={transfer.from + "-" + transfer.to}>
            {getMemberName(group, transfer.from)} pays {getMemberName(group, transfer.to)}{" "}
            {formatMoney(transfer.amount)}
          </li>
        ))}
      </ul>
      {transfers.length === 0 && <p id="emptySettlement">All settled up!</p>}

      <button id="copySettlementBtn" className="full" onClick={handleCopy}>
        Copy settlement
      </button>
      <p id="copyMessage">{notice ? notice.text : ""}</p>
    </section>
  );
}

export default SettlementScreen;