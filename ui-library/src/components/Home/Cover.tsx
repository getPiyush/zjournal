import { SyntheticEvent, useEffect, useState } from "react";

import { cn } from "../../ui/cn";
import { CategoryIcon, categoryHue } from "./categoryIcons";

const imageShapes = {
  // Edge-to-edge with a fixed shape, so cards in a row line up.
  cover: "w-full p-0 aspect-video object-cover object-center",
  // Inside a card's text: rounded, and no taller than 350px.
  card: "w-full p-0 my-3 rounded max-h-[350px] object-cover object-center",
  // The image's own shape, shrunk to fit (an article's own pictures).
  natural: "max-w-full h-auto",
};

// The tint for a category's placeholder: a light gradient, with darker text and icon.
export const hueStyle = (hue: number) => ({
  background: `linear-gradient(135deg, hsl(${hue} 45% 93%) 0%, hsl(${(hue + 30) % 360} 40% 82%) 100%)`,
  color: `hsl(${hue} 35% 30%)`,
});

// The image to show, or "" once it fails to load (or loads as a blank 1px tracking image), so the
// caller can show a placeholder instead of an empty slot. Starts over when the image changes.
export const useCoverImage = (image: string) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image]);
  return {
    src: failed ? "" : image,
    onError: () => setFailed(true),
    onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
      if (event.currentTarget.naturalWidth <= 1) setFailed(true);
    },
  };
};

type CoverProps = {
  image: string;
  category?: string;
  className?: string;
  lazy?: boolean;
  // Defaults to empty: on cards the image just illustrates the title beside it.
  alt?: string;
  id?: string;
  // A fixed 16:9 crop unless the caller wants another shape.
  shape?: keyof typeof imageShapes;
};

// An article's image, or, when it has none or it breaks, a tinted placeholder with the category's
// icon and name. The placeholder is hidden from screen readers, like a decorative image.
export const Cover = ({
  image,
  category = "",
  className,
  lazy = false,
  alt = "",
  id,
  shape = "cover",
}: CoverProps) => {
  const { src, onError, onLoad } = useCoverImage(image.trim());
  return src ? (
    <img
      id={id}
      className={cn(imageShapes[shape], className)}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      src={src}
      onError={onError}
      onLoad={onLoad}
    />
  ) : (
    // Stands in for a missing or broken image: same shape, tinted per category, with the
    // category's icon and name, so a card without a picture still lines up with the ones beside it.
    <div
      id={id}
      className={cn(
        "cover-placeholder flex w-full aspect-video flex-col items-center justify-center gap-2 p-4",
        "text-center text-[0.8rem] font-semibold tracking-[0.08em] uppercase",
        "[&_svg]:h-auto [&_svg]:w-[clamp(2.5rem,22%,5.5rem)] [&_svg]:opacity-85",
        className
      )}
      style={hueStyle(categoryHue(category))}
      aria-hidden="true"
    >
      <CategoryIcon category={category} />
      {category && <span>{category}</span>}
    </div>
  );
};
