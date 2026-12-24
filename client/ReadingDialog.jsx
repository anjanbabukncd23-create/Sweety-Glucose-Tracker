import React, { useEffect, useRef, useState } from "react";
import { api, write } from "./api";

export function ReadingDialog({ model, user, close, saved }) {
  const ref = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const deleting = model.mode === "delete";
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const path = "/readings" + (model.id ? "/" + model.id : "");
      if (deleting) await api(path, { method: "DELETE" });
      else
        await api(
          path,
          write(model.id ? "PUT" : "POST", {
            date: data.date,
            slot: Number(data.slot),
            value: data.value.trim() === "" ? null : Number(data.value),
          }),
        );
      saved(deleting ? model.date : data.date);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <h2>
          {deleting
            ? "Delete reading?"
            : model.id
              ? "Edit reading"
              : "Add reading"}
        </h2>
        {deleting ? (
          <p>
            Remove the {model.value} mg/dl reading for {user.slots[model.slot]}{" "}
            on {model.date}?
          </p>
        ) : (
          <>
            <label>
              Date
              <input
                name="date"
                type="date"
                defaultValue={model.date}
                max={user.today}
              />
            </label>
            <label>
              Time slot
              <select name="slot" defaultValue={model.slot}>
                {user.slots.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Glucose value (mg/dl)
              <input
                name="value"
                type="number"
                min="40"
                max="600"
                step="1"
                defaultValue={model.value}
                placeholder="Enter a whole number"
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button className={deleting ? "danger" : "primary"} disabled={busy}>
            {deleting ? "Delete reading" : "Save reading"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
