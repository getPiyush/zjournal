import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@zjournal/ui-library";
import { applicationProperties } from "../ApplicationConstants";
import { useJournal } from "../datastore/contexts/JournalContext";
import TemplateRendererView from "../components/TemplateRendererView";

export default function Home() {
  const { state: jState } = useJournal();
  const categories = (jState.journal.categories || []).filter((category) => category !== "All");

  useEffect(() => {
    window.document.title = `Home - ${applicationProperties.title}`;
  }, []);

  const invalidArticleFound = (articleId: string) => {
    console.log("Invalid Article Found ", articleId);
  };

  return (
    <div className="container">
      {/* Inset to line up with the cards, which sit inside the template's own nested container. */}
      <section className="mb-6 px-6" aria-labelledby="home-intro-text">
        <p className="mb-4 text-xl font-light" id="home-intro-text">
          Hand-picked reading from reputable sources: short summaries, each with a link to the
          full original.
        </p>
        {categories.length > 0 && (
          // One scrolling line on phones; wraps from tablet width.
          <nav
            className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-x-visible"
            aria-label="Browse by category"
          >
            {categories.map((category) => (
              <Button key={category} asChild variant="outline-secondary" size="sm" className="m-0 flex-none rounded-full">
                <Link to={`/web/articles?categoryId=${encodeURIComponent(category)}`}>{category}</Link>
              </Button>
            ))}
          </nav>
        )}
      </section>
      <TemplateRendererView
        invalidArticleError={invalidArticleFound}
        dataString={jState.journal.templateData}
        mode="view"
      />
    </div>
  );
}
