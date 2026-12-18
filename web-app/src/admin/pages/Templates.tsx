import { Fragment } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { PageTitle } from "@zjournal/ui-library";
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
      <div className="row">
        <div className="col">
          <PageTitle title={`Edit ${current.label} Page Template`} />
        </div>
      </div>
      <div className="row">
        <div className="col">
          <div className="btn-group" role="group" aria-label="Template to edit">
            {TEMPLATES.map(({ slug, label }) => (
              <Fragment key={slug}>
                <input
                  type="radio"
                  className="btn-check"
                  name="templateMode"
                  id={`template-${slug}`}
                  autoComplete="off"
                  onChange={() => navigate(`/admin/templates/${slug}`)}
                  checked={current.slug === slug}
                />
                <label className="btn btn-outline-primary" htmlFor={`template-${slug}`}>
                  {label}
                </label>
              </Fragment>
            ))}
          </div>
          <hr />
        </div>
      </div>
      <div className="row">
        <div className="col">
          <Editor />
        </div>
      </div>
    </div>
  );
}
