import { Link } from "react-router-dom";
import { CategoryIcon, categoryHue, cn } from "@zjournal/ui-library";

// One line per category the journal ships with. Categories an admin adds later still get a card,
// just without a description.
export const categoryDescriptions: Record<string, string> = {
  Art: "Painting, design, museums and the stories behind the work.",
  Engineering: "How things are built: structures, machines and the people who design them.",
  History: "Archaeology, past civilizations and the events that shaped today.",
  Mathematics: "Proofs, puzzles and the ideas underneath everything else.",
  Medicine: "Health research, clinical breakthroughs and public health.",
  Philosophy: "Ethics, mind, and the big questions, old and new.",
  Physics: "From particles to cosmology: how the universe works.",
  Psychology: "Behaviour, the brain and why we think the way we do.",
  Science: "Discoveries across biology, chemistry, climate and beyond.",
  "Software Development": "Programming, the web platform and engineering practice.",
  Space: "Missions, telescopes, planets and the search for life.",
  Technology: "Gadgets, AI, the internet and how tech changes daily life.",
};

// A grid of cards, one per category, each linking to that category's articles. Each card carries
// its category's icon as a faint background, in the same tint the article placeholders use.
export default function CategoryCards({ categories }: { categories: string[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <Link
          key={category}
          className={cn(
            "category-card group relative flex h-full flex-col overflow-hidden rounded-md border border-black/[.175] bg-white text-inherit no-underline",
            "transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:text-inherit hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)]",
            "focus-visible:-translate-y-0.5 focus-visible:shadow-[0_4px_12px_rgba(0,0,0,0.12)] motion-reduce:transition-none"
          )}
          to={`/web/articles?categoryId=${encodeURIComponent(category)}`}
        >
          <span
            className={cn(
              "pointer-events-none absolute -right-3 -bottom-3 w-24 opacity-20 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
              "transition-[opacity,transform] duration-150 group-hover:-rotate-6 group-hover:scale-105 group-hover:opacity-30",
              "group-focus-visible:-rotate-6 group-focus-visible:scale-105 group-focus-visible:opacity-30 motion-reduce:transition-none"
            )}
            style={{ color: `hsl(${categoryHue(category)} 45% 45%)` }}
          >
            <CategoryIcon category={category} />
          </span>
          <div className="relative flex-auto p-4 pr-[4.5rem]">
            <h6 className="mb-1">{category}</h6>
            {categoryDescriptions[category] && (
              <p className="mb-0 text-sm text-muted">{categoryDescriptions[category]}</p>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
