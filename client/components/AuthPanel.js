"use client";

import { useState } from "react";
import { loginUser, registerUser } from "../lib/api";

const initialForm = {
  username: "",
  email: "",
  password: ""
};

export default function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload =
        mode === "register"
          ? {
              username: form.username.trim(),
              email: form.email.trim(),
              password: form.password
            }
          : {
              email: form.email.trim(),
              password: form.password
            };

      const response =
        mode === "register"
          ? await registerUser(payload)
          : await loginUser(payload);

      onAuth(response);
      setForm(initialForm);
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card authCard">
      <div className="authHeader">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
          <p className="muted">
            {mode === "login"
              ? "Connect with friends and share updates."
              : "Join the community in under a minute."}
          </p>
        </div>
        <div className="authTabs" role="tablist" aria-label="Auth mode">
          <button
            type="button"
            className={mode === "login" ? "tab active" : "tab"}
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "tab active" : "tab"}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="stack">
        {mode === "register" && (
          <input
            value={form.username}
            onChange={(e) => setForm((v) => ({ ...v, username: e.target.value }))}
            placeholder="Username"
            required
          />
        )}
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm((v) => ({ ...v, email: e.target.value }))}
          placeholder="Email"
          required
        />
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm((v) => ({ ...v, password: e.target.value }))}
          placeholder="Password"
          required
          minLength={6}
        />

        {error && <p className="error">{error}</p>}
        <button disabled={loading} type="submit">
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </button>
      </form>
    </section>
  );
}
