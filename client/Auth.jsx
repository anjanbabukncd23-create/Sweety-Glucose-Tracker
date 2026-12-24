import React, { useState } from "react";
import { Brand, Icon, slotIcons } from "./ui";
import { api, write } from "./api";

export function Auth({ onUser }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      onUser(
        await api(
          "/auth/" + (register ? "register" : "login"),
          write("POST", Object.fromEntries(new FormData(e.target))),
        ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <aside>
        <Brand />
        <div>
          <h1>
            Your glucose
            <br />
            logbook.
          </h1>
          <p>
            Four daily time slots. One place to record your readings and review
            your reports.
          </p>
          <div className="slotstrip">
            {slotIcons.map((s) => (
              <Icon key={s} name={s} />
            ))}
          </div>
        </div>
      </aside>
      <main>
        <form key={register} onSubmit={submit}>
          <h1>{register ? "Create an account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Start your personal glucose logbook."
              : "Sign in to open your logbook."}
          </p>
          {register && (
            <label>
              Name
              <input name="name" autoComplete="name" required maxLength="80" />
            </label>
          )}
          <label>
            Email address
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 8 : 1}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {register ? "Create account" : "Sign in"}
          </button>
          <p>
            {register ? "Already registered?" : "New to Sweety?"}{" "}
            <button
              type="button"
              className="link"
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Sign in" : "Create an account"}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
