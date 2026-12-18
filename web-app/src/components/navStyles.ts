// Shared look for the site's and the admin panel's nav bars.

// The bar itself: full width, with the brand on the left and the links on the right.
export const navBarClasses = "flex flex-wrap items-center justify-between bg-white px-3 py-2 border-b border-primary/25";

// The button that shows or hides the links on narrow screens.
export const navTogglerClasses =
  "rounded-md border border-black/10 px-3 py-1 text-black/55 hover:text-black/75 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

// A link (or a link-like button). The page's own link is marked with aria-current="page".
export const navLinkClasses =
  "mx-2 my-0 block border-0 border-b-2 border-transparent bg-transparent px-0 py-2 text-left text-black/55 no-underline transition-colors " +
  "hover:border-black hover:font-bold hover:text-accent " +
  "aria-[current=page]:border-black aria-[current=page]:font-extrabold aria-[current=page]:text-accent";
