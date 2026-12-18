import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Search } from "lucide-react";
import { Logo, ThemeMenu } from "@zjournal/ui-library";
import { updatePage } from "../datastore/actions/JournalActions";
import { useJournal } from "../datastore/contexts/JournalContext";
import { applicationProperties } from "../ApplicationConstants";
import { navBarClasses, navLinkClasses, navTogglerClasses } from "../components/navStyles";

const links = [
  { to: "/web/home", label: "Home" },
  { to: "/web/aboutus", label: "About" },
  { to: "/web/contactus", label: "Contact" },
  { to: "/web/iqa", label: "Q&A" },
  { to: "/web/articles", label: "Search", icon: true },
];

// Categories and Archive open the side panel rather than a page.
const panels = [
  { page: "categories", label: "Categories" },
  { page: "blogs", label: "Archive" },
];

export default function Header() {
  const { dispatch } = useJournal();
  const location = useLocation().pathname;
  const navigate = useNavigate();
  // The links fold away behind a menu button on narrow screens.
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const openPanel = (page: string) => {
    updatePage(page, dispatch);
    closeMenu();
  };

  return (
    <header>
      <nav className={`${navBarClasses} fixed inset-x-0 top-0 z-30`}>
        <Logo
          image="/images/patrikaz_logo_eng.jpeg"
          subtext={`by ${applicationProperties.author}`}
          onClick={() => navigate("/web/home")}
        />
        {/* Always in view: beside the menu button on narrow screens, after the links on wide ones. */}
        <div className="flex items-center gap-1 md:order-last md:ml-2">
          <ThemeMenu />
          <button
            className={`${navTogglerClasses} md:hidden`}
            type="button"
            aria-controls="navbarCollapse"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu aria-hidden="true" className="size-6" />
          </button>
        </div>
        <div className={`${menuOpen ? "block" : "hidden"} w-full md:ml-auto md:flex md:w-auto md:justify-end`} id="navbarCollapse">
          <ul className="m-0 mb-2 flex list-none flex-col p-0 md:mb-0 md:flex-row">
            {links.map(({ to, label, icon }) => (
              <li key={to}>
                <Link
                  className={`${navLinkClasses} inline-flex items-center gap-1`}
                  aria-current={location === to ? "page" : undefined}
                  to={to}
                  onClick={closeMenu}
                >
                  {icon && <Search aria-hidden="true" className="size-4" />}
                  {label}
                </Link>
              </li>
            ))}
            {panels.map(({ page, label }) => (
              <li key={page}>
                <button type="button" className={navLinkClasses} aria-haspopup="dialog" onClick={() => openPanel(page)}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
