"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Connexion impossible.");
      router.replace("/admin");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Connexion impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit}>
      <label className="field-label">Adresse e-mail
        <input autoComplete="username" autoCapitalize="none" maxLength={254} onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
      </label>
      <label className="field-label">Mot de passe
        <input autoComplete="current-password" maxLength={200} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
      </label>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <button className="button button-primary button-full" disabled={busy} type="submit">
        {busy ? "Connexion…" : "Se connecter"}
      </button>
      <p className="form-footnote">Accès réservé au personnel autorisé du restaurant.</p>
    </form>
  );
}
