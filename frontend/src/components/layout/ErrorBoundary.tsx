import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const RELOADED = 'neuca-reloaded-at';

/** A page whose file no longer exists on the server: the site was updated while it was open. */
const isOldVersion = (error: Error) => /dynamically imported module|Importing a module script failed|Loading chunk|preload CSS/i.test(error.message);

/** Shows a clear message, with the menu still there, when a page breaks. `page` changes with the address, which tries again.
 * `silent` is for what is not the page itself: it only disappears. */
export class ErrorBoundary extends Component<{ page: string; silent?: boolean; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
    if (!isOldVersion(error)) return;
    try {
      // Once a minute at most, so that a page that stays broken does not reload for ever.
      if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return;
      sessionStorage.setItem(RELOADED, String(Date.now()));
      window.location.reload();
    } catch { /* Without storage, the button below does it. */ }
  }

  componentDidUpdate(previous: { page: string }) {
    if (this.state.failed && previous.page !== this.props.page) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.silent) return null;
    return (
      <div role="alert" className="section-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <h1 className="text-3xl">Un problème est arrivé</h1>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">Cette page n’a pas pu s’afficher. Réessayez. Si le problème continue, écrivez au bureau.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="hero" onClick={() => window.location.reload()}><RefreshCw className="h-4 w-4" aria-hidden="true" />Réessayer</Button>
          <Button variant="outline" asChild><a href="/">Retour à l’accueil</a></Button>
        </div>
      </div>
    );
  }
}
