import { useState, useEffect, useCallback } from "react";
import { Routes, Route, Navigate, Link, useNavigate, useLocation } from "react-router";
import { useTheme } from "./hooks/useTheme.js";
import { loadAppData, saveAppData } from "./storage.js";
import { nextId } from "./logic/logic.js";
import { groupPath, startPath, GROUPS_PATH, NEW_GROUP_PATH } from "./paths.js";
import GroupsScreen from "./components/GroupsScreen.jsx";
import CreateGroupScreen from "./components/CreateGroupScreen.jsx";
import GroupPage from "./components/GroupPage.jsx";
import NotFoundScreen from "./components/NotFoundScreen.jsx";

// Start every new address at the top of the page
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(
    function () {
      window.scrollTo(0, 0);
    },
    [pathname]
  );

  return null;
}

function App() {
  const [theme, toggleTheme] = useTheme();
  const [appData, setAppData] = useState(loadAppData);
  const navigate = useNavigate();

  // Save after every change, so no action can forget to
  useEffect(
    function () {
      saveAppData(appData);
    },
    [appData]
  );

  // Records the last opened group. It gives back the same object when nothing
  // changes, so React does not redraw. useCallback keeps this one function the
  // same between draws, so the effect in GroupPage does not run every time.
  const visitGroup = useCallback(function (id) {
    setAppData(data => (data.currentGroupId === id ? data : { ...data, currentGroupId: id }));
  }, []);

  function deleteGroup(id) {
    setAppData(data => ({
      groups: data.groups.filter(group => group.id !== id),
      currentGroupId: data.currentGroupId === id ? null : data.currentGroupId
    }));
  }

  function createGroup(group) {
    setAppData(data => ({
      groups: [...data.groups, group],
      currentGroupId: group.id
    }));
    navigate(groupPath(group.id));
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
      <ScrollToTop />

      <header className="topbar">
        <h1>
          <Link to="/">SplitBill</Link>
        </h1>
        <button
          className="secondary"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to={startPath(appData)} replace />} />
        <Route
          path={GROUPS_PATH}
          element={<GroupsScreen groups={appData.groups} onDelete={deleteGroup} />}
        />
        <Route
          path={NEW_GROUP_PATH}
          element={
            <CreateGroupScreen
              nextGroupId={nextId(appData.groups)}
              canCancel={appData.groups.length > 0}
              onCreate={createGroup}
            />
          }
        />
        <Route
          path="/groups/:groupId/*"
          element={
            <GroupPage groups={appData.groups} onChange={changeGroup} onVisit={visitGroup} />
          }
        />
        <Route path="*" element={<NotFoundScreen message="This page does not exist." />} />
      </Routes>
            <footer className="site-footer">
        <p>
          Your data stays in this browser.{" "}
          <a href="https://github.com/Vighnesh279/SplitBill" target="_blank" rel="noreferrer">
            Source code
          </a>
        </p>
      </footer>
    </>
  );
}

export default App;