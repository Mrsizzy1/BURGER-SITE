import type { Metadata } from "next";
import { OrderTracking } from "@/components/OrderTracking";

export const metadata: Metadata = {
  title: "Suivi de commande",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <section className="page-section">
      <div className="page-heading compact-heading"><p className="eyebrow">Nous préparons votre commande</p><h1>Suivi<span className="heading-dot">.</span></h1></div>
      <div className="section-wrap"><OrderTracking token={token} /></div>
    </section>
  );
}
