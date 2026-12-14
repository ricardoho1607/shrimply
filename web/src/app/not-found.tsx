import Link from "next/link";

export default function NotFound() {
  return (
    <main className="ocean-theme" data-public-page="missing">
      <h1>Page not found.</h1>
      <p>The page you are looking for does not exist or may have moved.</p>
      <Link href="/" className="btn-primary">Return home</Link>
    </main>
  );
}
