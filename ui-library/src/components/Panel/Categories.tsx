import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { allArticlesIcon, CategoryIcon, categoryHue } from "../Home/categoryIcons";
import { hueStyle } from "../Home/Cover";

// "All articles" takes the site's accent blue rather than a hue made from its name.
const allHue = 202;

type CategoriesProps = {
  categories: string[];
  basePath?: string;
  /** Called when a category is picked, e.g. to close the panel showing this list. */
  onNavigate?: () => void;
};

export default function Categories({ categories, basePath = "/web", onNavigate }: CategoriesProps) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onArticles = pathname === `${basePath}/articles`;
  const currentCategory = params.get("categoryId") || "All";

  const isCurrent = (category: string) => onArticles && currentCategory === category;
  const hueFor = (category: string) => (category === "All" ? allHue : categoryHue(category));
  const hrefFor = (category: string) =>
    category === "All"
      ? `${basePath}/articles`
      : `${basePath}/articles?categoryId=${encodeURIComponent(category)}`;

  if (!categories?.length) return null;

  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {categories.map((category, index) => {
        const hue = hueFor(category);
        return (
          <li key={`category_${index}_${category}`}>
            {/* One row: the category's icon on a tile in its tint, then its name. The current
                category keeps a wash of its tint behind the whole row. */}
            <Link
              to={hrefFor(category)}
              onClick={onNavigate}
              aria-current={isCurrent(category) ? "page" : undefined}
              style={{ "--hue": hue } as React.CSSProperties}
              className={
                "group flex items-center gap-3 rounded-[0.6rem] py-[0.4rem] pr-3 pl-[0.4rem] text-inherit no-underline " +
                "transition-colors duration-150 motion-reduce:transition-none " +
                "hover:bg-[hsl(var(--hue)_45%_95%)] hover:text-inherit focus-visible:bg-[hsl(var(--hue)_45%_95%)] " +
                "aria-[current=page]:bg-[hsl(var(--hue)_45%_92%)] aria-[current=page]:font-bold aria-[current=page]:text-[hsl(var(--hue)_40%_22%)]"
              }
            >
              <span
                aria-hidden="true"
                style={hueStyle(hue)}
                className={
                  "flex size-10 flex-none items-center justify-center rounded-[0.6rem] [&_svg]:size-[1.6rem] " +
                  "transition-transform duration-150 group-hover:-rotate-6 group-hover:scale-[1.06] " +
                  "group-focus-visible:-rotate-6 group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:transform-none"
                }
              >
                <CategoryIcon category={category}>
                  {category === "All" ? allArticlesIcon : undefined}
                </CategoryIcon>
              </span>
              <span className="min-w-0 flex-auto">{category === "All" ? "All articles" : category}</span>
              <ChevronRight aria-hidden="true" focusable="false" className="size-[0.9rem] flex-none opacity-40" strokeWidth={2.5} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
