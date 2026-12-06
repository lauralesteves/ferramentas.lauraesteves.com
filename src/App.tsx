import { Footer } from './components/Footer/Footer';
import { GithubCorner } from './components/GithubCorner/GithubCorner';
import { Home } from './components/Home/Home';
import { Navbar } from './components/Navbar/Navbar';
import { NotFound } from './components/NotFound/NotFound';
import { ToolPage } from './components/ToolPage/ToolPage';
import { usePath } from './lib/router';
import { findTool } from './tools/catalog';

export default function App() {
  const path = usePath();
  const slug = path.replace(/^\/+|\/+$/g, '');
  const tool = slug ? findTool(slug) : undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <Navbar />
      <GithubCorner />
      <main id="conteudo" className="flex-1 pt-16 pb-24">
        {slug === '' ? (
          <Home />
        ) : tool ? (
          <ToolPage key={tool.slug} tool={tool} />
        ) : (
          <NotFound path={path} />
        )}
      </main>
      <Footer />
    </div>
  );
}
