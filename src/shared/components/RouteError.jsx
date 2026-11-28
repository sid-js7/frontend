import { Link } from 'react-router-dom';

/** Shown when a route throws (e.g. a lazy chunk failed to load after a deploy). */
export default function RouteError() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 text-center text-fg">
      <div className="max-w-md">
        <p className="font-display text-9xl leading-none font-bold text-brand">Oops</p>
        <h1 className="mt-2 text-4xl font-bold">Something went wrong</h1>
        <p className="mt-3 text-muted">Please reload the page. If it keeps happening, contact support.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="cut h-12 bg-brand px-8 font-display text-lg font-bold tracking-wide text-white uppercase hover:brightness-110"
          >
            Reload
          </button>
          <Link
            to="/"
            className="cut inline-flex h-12 items-center border-2 border-fg px-8 font-display text-lg font-bold tracking-wide uppercase hover:bg-fg hover:text-bg"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
