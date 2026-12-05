import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const metadata: Metadata = {
  title: "Connexion administration",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <section className="admin-login-page">
      <div className="admin-login-card">
        <span className="brand-mark" aria-hidden="true">TBK</span>
        <p className="eyebrow">Espace sécurisé</p>
        <h1>Administration</h1>
        <p className="login-intro">Connectez-vous pour gérer la carte, les commandes et les informations du restaurant.</p>
        <AdminLoginForm />
      </div>
    </section>
  );
}
