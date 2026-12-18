import { Suspense, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { Logo } from "../remotes/uiLibraryComponents";
import { updatePage } from "../datastore/actions/JournalActions";
import { useJournal } from "../datastore/contexts/JournalContext";

const navLinkClasses =
  "pz:mx-2 pz:my-0 pz:block pz:border-0 pz:border-b-2 pz:border-transparent pz:bg-transparent pz:px-0 pz:py-2 pz:text-left pz:text-black/55 pz:no-underline pz:transition-colors " +
  "pz:hover:border-black pz:hover:font-bold pz:hover:text-accent " +
  "pz:aria-[current=page]:border-black pz:aria-[current=page]:font-extrabold pz:aria-[current=page]:text-accent";

const links = [
  { to: "/home", label: "Home" },
  { to: "/aboutus", label: "About" },
];

// Categories and More open the side panel rather than a page.
const panels = [
  { page: "categories", label: "Categories" },
  { page: "blogs", label: "More" },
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
      <nav className="pz:fixed pz:inset-x-0 pz:top-0 pz:z-30 pz:flex pz:flex-wrap pz:items-center pz:justify-between pz:border-b pz:border-primary/25 pz:bg-white pz:px-3 pz:py-2">
        <Suspense fallback={<span />}>
          <Logo
            image="/images/patrikaz_logo_eng.jpeg"
            subtext={`for your daily reads`}
            onClick={() => navigate("/home")}
          />
        </Suspense>
        <button
          className="pz:rounded-md pz:border pz:border-black/10 pz:px-3 pz:py-1 pz:text-black/55 pz:hover:text-black/75 pz:focus-visible:ring-4 pz:focus-visible:ring-primary/25 pz:focus-visible:outline-none pz:md:hidden"
          type="button"
          aria-controls="navbarCollapse"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu aria-hidden="true" className="pz:size-6" />
        </button>
        <div className={`${menuOpen ? "pz:block" : "pz:hidden"} pz:w-full pz:md:flex pz:md:w-auto pz:md:justify-end`} id="navbarCollapse">
          <ul className="pz:m-0 pz:mb-2 pz:flex pz:list-none pz:flex-col pz:p-0 pz:md:mb-0 pz:md:flex-row">
            {links.map(({ to, label }) => (
              <li key={to}>
                <Link
                  className={navLinkClasses}
                  aria-current={location === to ? "page" : undefined}
                  to={to}
                  onClick={closeMenu}
                >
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
