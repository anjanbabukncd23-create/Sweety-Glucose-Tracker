import React from "react";
import { Icon, slotIcons } from "./ui";
import { pretty } from "./api";

export function Stats({ report }) {
  return (
    <div className="stats">
      {[
        ["Average", "avg", report.average?.toFixed(1)],
        ["Highest", "up", report.highest],
        ["Lowest", "down", report.lowest],
        ["Readings", "count", report.count],
      ].map(([title, icon, value], i) => (
        <article key={title}>
          <div>
            <span>{title}</span>
            <i className={"tone t" + i}>
              <Icon name={icon} />
            </i>
          </div>
          <strong>{value ?? "—"}</strong>
          {i < 3 && <small> mg/dl</small>}
        </article>
      ))}
    </div>
  );
}
export function DayTable({ report, user, edit, allowEdit }) {
  return (
    <div className="panel">
      <header>
        <h2>Daily readings</h2>
        <span className="pill">{report.count} of 4 recorded</span>
      </header>
      {!report.count && (
        <p className="empty">
          Your logbook is ready. Add your first reading for this date.
        </p>
      )}
      {user.slots.map((slot, i) => {
        const r = report.readings.find((x) => x.slot === i);
        return (
          <div className="row" key={slot}>
            <i className={"tone t" + i}>
              <Icon name={slotIcons[i]} />
            </i>
            <b>{slot}</b>
            <span className="rowvalue">
              {r ? (
                <>
                  <strong>{r.value}</strong> mg/dl
                </>
              ) : (
                "—"
              )}
            </span>
            {allowEdit && (
              <div className="actions">
                {r ? (
                  <>
                    <button aria-label={"Edit " + slot} onClick={() => edit(r)}>
                      <Icon name="edit" />
                    </button>
                    <button
                      aria-label={"Delete " + slot}
                      onClick={() => edit({ ...r, mode: "delete" })}
                    >
                      <Icon name="trash" />
                    </button>
                  </>
                ) : (
                  <button
                    aria-label={"Add " + slot}
                    onClick={() => edit({ slot: i, date: report.start })}
                  >
                    <Icon name="plus" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Month({ report }) {
  const days = new Map();
  report.readings.forEach((r) => {
    const values = days.get(r.date) || [];
    values.push(r.value);
    days.set(r.date, values);
  });
  return (
    <div className="panel">
      <header>
        <h2>Daily averages</h2>
        <span className="pill">mg/dl</span>
      </header>
      {!days.size ? (
        <p className="empty">
          No readings in this period. Choose another date or add a reading to
          your logbook.
        </p>
      ) : (
        <div className="bars">
          {[...days].map(([date, v]) => {
            const avg = v.reduce((a, b) => a + b, 0) / v.length;
            return (
              <div className="bar" key={date}>
                <span>{pretty(date, { day: "numeric", month: "short" })}</span>
                <div>
                  <i style={{ width: (avg / report.highest) * 100 + "%" }} />
                </div>
                <b>{avg.toFixed(1)}</b>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
