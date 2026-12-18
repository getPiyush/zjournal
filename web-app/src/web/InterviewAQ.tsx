import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Input,
  parsex,
} from "@zjournal/ui-library";
import { getQnAsDB } from "../datastore/actions/QnAActions";
import { useQnA } from "../datastore/contexts/QnAContext";
import { applicationProperties } from "../ApplicationConstants";

// Below this many questions a search box is more clutter than help.
const SEARCH_THRESHOLD = 6;

// Answers are HTML; search their text, not their markup.
const textOf = (html: string = "") => html.replace(/<[^>]*>/g, " ");

export default function InterviewQA() {
  const { dispatch, state: qnaState } = useQnA();
  const { qnas, status } = qnaState;
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  // The server already filters to published questions; filtering here too drops the context's
  // empty placeholder and anything the admin pages loaded earlier in this tab.
  // Item ids include the position, so two questions saved with the same id still open separately.
  const publishedQnas = qnas
    .filter((qna) => qna.published)
    .reverse()
    .map((qna, index) => ({ ...qna, number: index + 1, itemId: `qna_${index + 1}` }));
  const loading = status === "" || status === "get_qnas_loading";

  const needle = query.trim().toLowerCase();
  const visibleQnas = needle
    ? publishedQnas.filter((qna) =>
        `${qna.question} ${textOf(qna.answer)}`.toLowerCase().includes(needle)
      )
    : publishedQnas;
  const allOpen = visibleQnas.length > 0 && visibleQnas.every((qna) => openIds.includes(qna.itemId));

  useEffect(() => {
    window.document.title = `Q&A - ${applicationProperties.title}`;
    getQnAsDB(dispatch, true);
  }, []);

  // A link like /web/qna#qna_2 opens that question once the questions have loaded.
  useEffect(() => {
    const hashId = window.location.hash.slice(1);
    const target = publishedQnas.find((qna) => qna.itemId === hashId);
    if (!target) return;
    setOpenIds((ids) => (ids.includes(hashId) ? ids : [...ids, hashId]));
    document.getElementById(`${hashId}_heading`)?.scrollIntoView?.({ block: "start" });
  }, [publishedQnas.length]);

  // Radix reports the new set of open questions; the one just opened (if any) goes in the address.
  const onOpenChange = (ids: string[]) => {
    const opened = ids.find((id) => !openIds.includes(id));
    setOpenIds(ids);
    // Keep the address shareable without adding a history entry per click.
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", opened ? `#${opened}` : `${pathname}${search}`);
  };

  const toggleAll = () =>
    setOpenIds(allOpen ? [] : visibleQnas.map((qna) => qna.itemId));

  return (
    <div className="qna m-auto min-h-[93vh] w-full max-w-[1024px] min-w-[200px] px-8 pt-[100px] pb-8">
      <h4>Questions &amp; Answers</h4>
      <p className="text-muted">
        Common questions about {applicationProperties.title}: what it is, where the articles come
        from and how it runs.
      </p>

      {status === "get_qnas_error" ? (
        <p className="text-danger">Questions couldn't be loaded. Please try again later.</p>
      ) : loading && publishedQnas.length === 0 ? (
        <p className="text-muted">Loading questions…</p>
      ) : publishedQnas.length === 0 ? (
        <p className="text-muted">No questions have been answered yet.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
            {publishedQnas.length >= SEARCH_THRESHOLD && (
              <Input
                type="search"
                className="max-w-[320px] rounded px-2 py-1 text-sm"
                placeholder="Search questions"
                aria-label="Search questions"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            <Button variant="link" size="sm" className="ml-auto px-0" onClick={toggleAll} disabled={visibleQnas.length === 0}>
              {allOpen ? "Collapse all" : "Expand all"}
            </Button>
          </div>

          {visibleQnas.length === 0 ? (
            <p className="text-muted">No questions match “{query.trim()}”.</p>
          ) : (
            <Accordion type="multiple" value={openIds} onValueChange={onOpenChange} id="qnaAccordion">
              {visibleQnas.map((qna) => (
                <AccordionItem value={qna.itemId} id={qna.itemId} key={qna.itemId}>
                  <AccordionTrigger headingAs="h5" headingId={`${qna.itemId}_heading`}>
                    <span className="font-semibold text-accent">{qna.number}.</span>
                    {qna.question}
                  </AccordionTrigger>
                  {/* Closed answers are hidden on screen, but every answer prints. */}
                  <AccordionContent printClosed>{parsex(qna.answer)}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </>
      )}

      <p className="mt-6 text-sm print:hidden">
        Didn't find what you were looking for? <Link to="/web/contactus">Ask us a question</Link>.
      </p>
    </div>
  );
}
