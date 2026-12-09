import { useState, useEffect } from "react";
import { useTheme } from "./hooks/useTheme.js";
import { loadAppData, saveAppData } from "./storage.js";
import { nextId } from "./logic/logic.js";
import GroupsScreen from "./components/GroupsScreen.jsx";
import CreateGroupScreen from "./components/CreateGroupScreen.jsx";
import DashboardScreen from "./components/DashboardScreen.jsx";

// Which screen to show when the app opens
function pickStartScreen(data) {
  if (data.groups.some(group => group.id === data.currentGroupId)) {
    return "dashboard";
  }
  if (data.groups.length > 0) {
    return "groups";
  }
  return "create";
}

function App() {
  const [theme, toggleTheme] = useTheme();
  const [appData, setAppData] = useState(loadAppData);
  const [screen, setScreen] = useState(() => pickStartScreen(appData));

  // Save after every change, so no action can forget to
  useEffect(function () {
    saveAppData(appData);
  }, [appData]);

  const currentGroup =
    appData.groups.find(group => group.id === appData.currentGroupId) || null;

  function openGroup(id) {
    setAppData(data => ({ ...data, currentGroupId: id }));
    setScreen("dashboard");
  }

  function deleteGroup(id) {
    appData.groups.splice(appData.groups.findIndex(g => g.id === id), 1);
    setAppData(appData);
  }

  function createGroup(group) {
    setAppData(data => ({
      groups: [...data.groups, group],
      currentGroupId: group.id
    }));
    setScreen("dashboard");
  }

    // Replaces one group with a changed copy of itself
  function changeGroup(newGroup) {
    setAppData(data => ({
      ...data,
      groups: data.groups.map(group => (group.id === newGroup.id ? newGroup : group))
    }));
  }

  return (
    <>
      <header className="topbar">
        <h1>SplitBill</h1>
        <button
          className="secondary"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </header>

      {screen === "groups" && (
        <GroupsScreen
          groups={appData.groups}
          onOpen={openGroup}
          onDelete={deleteGroup}
          onNew={() => setScreen("create")}
        />
      )}

      {screen === "create" && (
        <CreateGroupScreen
          nextGroupId={nextId(appData.groups)}
          canCancel={appData.groups.length > 0}
          onCreate={createGroup}
          onCancel={() => setScreen("groups")}
        />
      )}

      {screen === "dashboard" && currentGroup && (
        <DashboardScreen
          key={currentGroup.id}
          group={currentGroup}
          onChange={changeGroup}
          onBack={() => setScreen("groups")}
        />
      )}
    </>
  );
}

export default App;