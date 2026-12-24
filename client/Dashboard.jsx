import React, { useEffect, useState } from "react";
import { Icon, Brand } from "./ui";
import { ReadingDialog } from "./ReadingDialog";
import { Stats, DayTable, Month } from "./Reports";
import { api, pretty } from "./api";

export function Dashboard({ user, onExit }) {
  const [page, setPage] = useState("logbook"),
    [type, setType] = useState("mtd"),
    [date, setDate] = useState(user.today);
  const [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [model, setModel] = useState(null),
    [rev, setRev] = useState(0);
  const daily = page === "logbook" || type === "daily";
  const path = "/reports/" + (daily ? "daily" : type) + "?date=" + date;
  const key = path + "@" + rev;
  useEffect(() => {
    let current = true;
    setError("");
    api(path)
      .then((data) => {
        if (current) setResult({ key, data });
      })
      .catch((err) => {
        if (current) {
          if (err.status === 401) onExit();
          else setError(err.message);
        }
      });
    return () => {
      current = false;
    };
  }, [key]);
  const report = result?.key === key ? result.data : null;
  const add = () => {
    const nextSlot = user.slots.findIndex(
      (_, i) => !report?.readings.some((r) => r.slot === i),
    );
    setModel({ date, slot: Math.max(0, nextSlot) });
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <Brand />
        <nav>
          {[
            ["logbook", "book", "Logbook"],
            ["reports", "chart", "Reports"],
          ].map(([id, icon, label]) => (
            <button
              aria-current={page === id ? "page" : undefined}
              key={id}
              onClick={() => setPage(id)}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
        </nav>
        <div className="profile">
          <span>{user.name.slice(0, 1).toUpperCase()}</span>
          <b>{user.name}</b>
          <button
            aria-label="Sign out"
            onClick={async () => {
              try {
                await api("/auth/logout", { method: "POST" });
                onExit();
              } catch (err) {
                setError(err.message);
              }
            }}
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="workspace">
        <div className="titlebar">
          <div>
            <h1>
              {page === "logbook" ? "Glucose logbook" : "Glucose reports"}
            </h1>
            <p>
              {page === "logbook"
                ? "Record and review your daily readings."
                : "Review your readings across a selected period."}
            </p>
          </div>
          {page === "logbook" && (
            <button className="primary" onClick={add}>
              <Icon name="plus" />
              Add reading
            </button>
          )}
        </div>
        {page === "reports" && (
          <div className="tabs">
            {[
              ["daily", "Daily"],
              ["mtd", "Month to date"],
              ["monthly", "Previous month"],
            ].map(([id, label]) => (
              <button
                aria-pressed={type === id}
                key={id}
                onClick={() => setType(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="dateband">
          <div>
            <span>{daily ? "Daily overview" : "Reporting period"}</span>
            <h2>
              {daily
                ? pretty(date, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })
                : report
                  ? pretty(report.start, { day: "numeric", month: "short" }) +
                    " – " +
                    pretty(report.end, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Loading period…"}
            </h2>
          </div>
          <label>
            Selected date
            <input
              aria-label="Selected date"
              type="date"
              value={date}
              max={user.today}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
          </label>
        </div>
        {error && (
          <p role="alert">
            {error} <button onClick={() => setRev(rev + 1)}>Retry</button>
          </p>
        )}
        {report ? (
          <>
            <Stats report={report} />
            {daily ? (
              <DayTable
                report={report}
                user={user}
                edit={setModel}
                allowEdit={page === "logbook"}
              />
            ) : (
              <Month report={report} />
            )}
          </>
        ) : (
          !error && <p role="status">Loading readings…</p>
        )}
        {model && (
          <ReadingDialog
            model={model}
            user={user}
            close={() => setModel(null)}
            saved={(d) => {
              setDate(d);
              setModel(null);
              setRev((v) => v + 1);
            }}
          />
        )}
      </main>
    </div>
  );
}
