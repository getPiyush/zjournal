import { Fragment } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { buttonClasses, cn, PageTitle } from "@zjournal/ui-library";
import { AboutTemplate } from "./templates/AboutTemplate";
import { HomeTemplate } from "./templates/HomeTemplate";
import { QnATemplate } from "./templates/QnATemplate";

// Each template has its own URL (/admin/templates/home, …). Switching is then a navigation, so
// the unsaved-changes guard in the Home and About editors asks before their draft is dropped.
const TEMPLATES = [
  { slug: "home", label: "Home", Editor: HomeTemplate },
  { slug: "about", label: "About", Editor: AboutTemplate },
  { slug: "qna", label: "QnA", Editor: QnATemplate },
] as const;

export default function Templates() {
  const { mode } = useParams();
  const navigate = useNavigate();
  const current = TEMPLATES.find(({ slug }) => slug === mode) ?? TEMPLATES[0];
  const { Editor } = current;

  return (
    <div className="template container">
      <PageTitle title={`Edit ${current.label} Page Template`} />
      {/* Radio buttons drawn as one segmented button. */}
      <div className="inline-flex" role="group" aria-label="Template to edit">
        {TEMPLATES.map(({ slug, label }) => (
          <Fragment key={slug}>
            <input
              type="radio"
              className="peer sr-only"
              name="templateMode"
              id={`template-${slug}`}
              autoComplete="off"
              onChange={() => navigate(`/admin/templates/${slug}`)}
              checked={current.slug === slug}
            />
            <label
              className={cn(
                buttonClasses({ variant: "outline-primary" }),
                "mb-0 -ml-px rounded-none first-of-type:ml-0 first-of-type:rounded-l-md last-of-type:rounded-r-md",
                "peer-checked:bg-primary peer-checked:text-white peer-focus-visible:z-[1] peer-focus-visible:ring-4 peer-focus-visible:ring-primary/25"
              )}
              htmlFor={`template-${slug}`}
            >
              {label}
            </label>
          </Fragment>
        ))}
      </div>
      <hr />
      <Editor />
    </div>
  );
}
