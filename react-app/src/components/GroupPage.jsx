import { useEffect } from "react";
import { useParams } from "react-router";
import { parseGroupId, groupScreenFor } from "../paths.js";
import DashboardScreen from "./DashboardScreen.jsx";
import SettlementScreen from "./SettlementScreen.jsx";
import NotFoundScreen from "./NotFoundScreen.jsx";

function GroupPage({ groups, onChange, onVisit }) {
  const params = useParams();
  const groupId = parseGroupId(params.groupId);
  const group = groups.find(item => item.id === groupId) || null;
  const view = groupScreenFor(params["*"]);
  const foundId = group ? group.id : null;

  // Remember the last group that was opened, also when it came from a typed address
  useEffect(
    function () {
      if (foundId !== null) {
        onVisit(foundId);
      }
    },
    [foundId, onVisit]
  );

  if (group === null) {
    return <NotFoundScreen message="This group does not exist." />;
  }
  if (view === null) {
    return <NotFoundScreen message="This page does not exist." />;
  }

  return (
    <>
      <div hidden={view !== "dashboard"}>
        <DashboardScreen key={group.id} group={group} onChange={onChange} />
      </div>

      {view === "settlement" && <SettlementScreen group={group} />}
    </>
  );
}

export default GroupPage;