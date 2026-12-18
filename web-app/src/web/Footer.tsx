import { Link } from "react-router-dom";
import { Bug } from "lucide-react";
import { applicationProperties } from "../ApplicationConstants";

const footerLinks = [
  { to: "/web/articles", label: "All articles" },
  { to: "/web/aboutus", label: "About" },
  { to: "/web/contactus", label: "Contact" },
  { to: "/web/iqa", label: "Q&A" },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-primary/25 bg-surface-muted py-4">
      <div className="container flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted">
          &copy; {new Date().getFullYear()} {applicationProperties.author}
          {process.env.NODE_ENV !== "production" && (
            <span
              title="Note : You are currently seeing development version, you might come across some alpha experiences."
              className="text-[crimson]"
            >
              {" {"}
              <Bug aria-label="Development build" className="inline size-3 fill-current align-[-0.125em]" />
              {"} "}
            </span>
          )}
        </span>
        <nav aria-label="Footer">
          <ul className="m-0 flex list-none gap-2 p-0">
            {footerLinks.map(({ to, label }) => (
              <li key={to}>
                <Link className="text-muted no-underline hover:text-accent hover:underline focus-visible:text-accent focus-visible:underline" to={to}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
