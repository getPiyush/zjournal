import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { ConfirmationButton } from "@zjournal/ui-library";
import { navBarClasses, navLinkClasses, navTogglerClasses } from "../components/navStyles";

type HeaderProps = {
  onLogout: () => void;
  userEmail?: string;
};

const links = [
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/templates", label: "Templates", prefix: true },
  { to: "/admin/editor", label: "Editor" },
  { to: "/admin/contacts", label: "Contacts" },
  { to: "/admin/purge", label: "Purge" },
];

export default function Header({ onLogout, userEmail }: HeaderProps) {
  const location = useLocation().pathname;
  // The links fold away behind a menu button below desktop width.
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className={navBarClasses}>
      <a className="mr-4 flex items-center py-1 text-xl text-black/90 no-underline hover:text-black/90" href="#">
        <img width="50px" className="p-2" src="/images/zjournal_logo.png" alt="" />
        Admin Panel
      </a>
      <button
        className={`${navTogglerClasses} lg:hidden`}
        type="button"
        aria-controls="navbarNav"
        aria-expanded={menuOpen}
        aria-label="Toggle navigation"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      <div
        className={`${menuOpen ? "flex" : "hidden"} w-full flex-col items-start lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:justify-between`}
        id="navbarNav"
      >
        <ul className="m-0 flex list-none flex-col p-0 lg:flex-row">
          {links.map(({ to, label, prefix }) => (
            <li key={to}>
              <Link
                className={navLinkClasses}
                aria-current={(prefix ? location.startsWith(to) : location === to) ? "page" : undefined}
                to={to}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center">
          {userEmail && <span className="mr-2 text-sm text-muted">{userEmail}</span>}
          <ConfirmationButton
            buttonText="Logout"
            confirmationClick={onLogout}
            confirmationMessage="Are you sure you want to log out?"
            iconComp={<LogOut aria-hidden="true" className="size-4" />}
            disabled={false}
          />
        </div>
      </div>
    </nav>
  );
}
