import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

import { Auth } from "./Auth";
import { Dashboard } from "./Dashboard";
import { api } from "./api";

function App() {
  const [user, setUser] = useState(undefined),
    [error, setError] = useState("");
  useEffect(() => {
    api("/me")
      .then(setUser)
      .catch((err) => {
        if (err.status === 401) setUser(null);
        else setError(err.message);
      });
  }, []);
  if (error)
    return (
      <main>
        <p role="alert">{error}</p>
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    );
  if (user === undefined)
    return (
      <main>
        <p role="status">Opening Sweety…</p>
      </main>
    );
  return user ? (
    <Dashboard user={user} onExit={() => setUser(null)} />
  ) : (
    <Auth onUser={setUser} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
