import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <Link className="brand footer-brand" href="/">
            <span className="brand-mark" aria-hidden="true">TBK</span>
            <span className="brand-name">THE BURGER <strong>KING</strong></span>
          </Link>
          <p>Le goût du partage,<br />au cœur de Lubumbashi.</p>
        </div>
        <nav aria-label="Liens du pied de page" className="footer-links">
          <Link href="/menu">Notre carte</Link>
          <Link href="/restaurant">Le restaurant</Link>
          <Link href="/contact">Nous contacter</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/admin/login">Administration</Link>
        </nav>
        <address>
          Avenue des Chutes, Lubumbashi<br />
          <a href="tel:+243855783726">+243 855 783 726</a>
        </address>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} The Burger King, Lubumbashi</span>
        <span>RDC · <a href="https://maps.google.com/?q=11.6578520,27.4717640" rel="noreferrer" target="_blank">Nous trouver ↗</a></span>
      </div>
    </footer>
  );
}
