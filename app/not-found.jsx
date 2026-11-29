import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Link href="/" className="brand"><span className="brand-mark">f</span><span>flow<span className="brand-light">engine</span></span></Link>
      <div className="not-found-card"><span className="not-found-code">404</span><h1>We couldn't find that flow.</h1><p>The booking experience may have moved or the link may be incorrect.</p><Link href="/" className="button button-primary">Back to all flows <span aria-hidden="true">↗</span></Link></div>
    </main>
  );
}
