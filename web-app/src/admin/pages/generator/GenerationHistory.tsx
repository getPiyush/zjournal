import { CSSProperties, Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CategoryIcon, categoryHue, getDate, parsex } from "@zjournal/ui-library";
import { getGenerationDayAPI, getGenerationHistoryAPI } from "../../../datastore/generatorApi";
import { GeneratedArticle, GenerationDate, GenerationDay } from "./types";

const errorMessage = (err: unknown) => (err instanceof Error && err.message ? err.message : String(err));

// "2026-10-28" is a local calendar day: new Date("2026-10-28") would read it as UTC midnight and
// show the day before anywhere west of Greenwich.
const localDay = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const plural = (n: number, word: string, words = `${word}s`) => `${n} ${n === 1 ? word : words}`;

// The category's tint, the same one its cards and article placeholders use.
const tint = (category: string) => ({ "--category-hue": categoryHue(category) } as CSSProperties);

function ArticleItem({ article }: { article: GeneratedArticle }) {
  const title = parsex(article.title) || article.id;
  return (
    <li>
      {article.sourceUrl ? (
        <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
          {title}
        </a>
      ) : (
        title
      )}{" "}
      <code className="small text-muted">{article.id}</code>
      {article.backend && (
        <>
          {" "}
          <Link className="small" to={`/admin/editor?id=${encodeURIComponent(article.id)}`}>
            Edit
          </Link>
        </>
      )}
      {article.ranAt && (
        <span className="small text-muted"> · {new Date(article.ranAt).toLocaleTimeString()}</span>
      )}
    </li>
  );
}

type DayDetailProps = {
  day: GenerationDay;
  // Show only this category's articles; null shows them all.
  only: string | null;
  onOnly: (category: string | null) => void;
};

// A date's articles, one card per category with the category's icon faint behind it.
function DayDetail({ day, only, onOnly }: DayDetailProps) {
  if (day.categories.length === 0) {
    return <p className="text-muted small mb-0">No new articles were generated on this date.</p>;
  }
  const shown = only ? day.categories.filter((group) => group.category === only) : day.categories;
  return (
    <div className="generation-day">
      {only && (
        <p className="small mb-2">
          Showing {only} only.{" "}
          <button type="button" className="btn btn-link btn-sm p-0 m-0 align-baseline" onClick={() => onOnly(null)}>
            Show all {plural(day.categories.length, "category", "categories")}
          </button>
        </p>
      )}
      <div className="row g-2">
        {shown.map((group) => (
          <div className={only ? "col-12" : "col-lg-6"} key={group.category}>
            <section className="generation-category h-100" aria-label={group.category} style={tint(group.category)}>
              <span className="generation-category-art">
                <CategoryIcon category={group.category} />
              </span>
              <h6 className="mb-1">
                {group.category} <span className="generation-count">{group.articles.length}</span>
              </h6>
              <ul className="generator-created">
                {group.articles.map((article) => (
                  <ArticleItem key={`${article.id}-${article.ranAt}`} article={article} />
                ))}
              </ul>
            </section>
          </div>
        ))}
      </div>
    </div>
  );
}

// Every date the generate command ran, with how many articles it created per category. Clicking a
// date lists that day's articles, grouped by category; clicking a category's chip lists just its. `refreshKey` changes when a run finishes.
export default function GenerationHistory({ refreshKey }: { refreshKey?: string }) {
  const [dates, setDates] = useState<GenerationDate[] | null>(null);
  const [error, setError] = useState<string>();
  const [open, setOpen] = useState<string | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const [days, setDays] = useState<Record<string, GenerationDay>>({});
  const [dayError, setDayError] = useState<string>();

  useEffect(() => {
    let current = true;
    setDays({});
    getGenerationHistoryAPI()
      .then((loaded) => {
        if (!current) return;
        setDates(loaded);
        setError(undefined);
      })
      .catch((err) => current && setError(`Couldn't load the generation history: ${errorMessage(err)}`));
    return () => {
      current = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!open || days[open]) return;
    let current = true;
    setDayError(undefined);
    getGenerationDayAPI(open)
      .then((day) => current && setDays((loaded) => ({ ...loaded, [open]: day })))
      .catch((err) => current && setDayError(`Couldn't load the articles for ${open}: ${errorMessage(err)}`));
    return () => {
      current = false;
    };
  }, [open, days]);

  return (
    <section aria-label="Generation history" className="mb-4">
      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}
      {dates && dates.length === 0 && <p className="text-muted">The generator hasn't recorded any runs yet.</p>}
      {dates && dates.length > 0 && (
        <table className="table table-sm align-middle generation-history">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Runs</th>
              <th scope="col">Articles</th>
              <th scope="col">By category</th>
            </tr>
          </thead>
          <tbody>
            {dates.map((row) => {
              const expanded = open === row.date;
              return (
                <Fragment key={row.date}>
                  <tr className={expanded ? "table-active" : undefined}>
                    <td className="text-nowrap">
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 m-0 text-decoration-none"
                        aria-expanded={expanded}
                        aria-controls={`generation-day-${row.date}`}
                        onClick={() => {
                          setOpen(expanded ? null : row.date);
                          setOnly(null);
                        }}
                      >
                        <i className={`bi ${expanded ? "bi-chevron-down" : "bi-chevron-right"} me-1`} aria-hidden="true" />
                        {getDate(localDay(row.date))}
                      </button>
                    </td>
                    <td>{row.runs}</td>
                    <td>{row.articles}</td>
                    <td>
                      {row.categories.length === 0 && <span className="text-muted small">none</span>}
                      {row.categories.map((c) => {
                        const active = expanded && only === c.category;
                        return (
                          <button
                            type="button"
                            key={c.category}
                            className={`generation-chip${active ? " active" : ""}`}
                            style={tint(c.category)}
                            aria-pressed={active}
                            title={`Show the ${c.category} articles from this date`}
                            onClick={() => {
                              setOpen(row.date);
                              setOnly(active ? null : c.category);
                            }}
                          >
                            <CategoryIcon category={c.category} />
                            {c.category} <span className="generation-count">{c.count}</span>
                          </button>
                        );
                      })}
                    </td>
                  </tr>
                  {expanded && (
                    <tr id={`generation-day-${row.date}`}>
                      <td colSpan={4}>
                        {days[row.date] ? (
                          <DayDetail day={days[row.date]} only={only} onOnly={setOnly} />
                        ) : dayError ? (
                          <div className="text-danger small">{dayError}</div>
                        ) : (
                          <span className="text-muted small">Loading {plural(row.articles, "article")}…</span>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
