type LogoProps = {
  title?: string;
  subtext?: string;
  image?: string;
  onClick?: () => void;
};

export const Logo = ({ title = "Article Collections", subtext, image, onClick }: LogoProps) => {
  return (
    <span
      className="blog-header font-['Merriweather',serif] text-xl leading-none text-brand hover:no-underline"
      onClick={onClick}
      role={onClick ? "button" : undefined}
    >
      {image ? (
        // The logo is dark ink on white. In the dark theme, invert it (turning the hue back so the
        // blue stays blue) and let the page show through where it was white.
        <img className="h-10 p-0 dark:mix-blend-lighten dark:hue-rotate-180 dark:invert" src={image} alt={title} />
      ) : (
        <b>{title}</b>
      )}
      {subtext && (
        <div className="pt-[0.2rem] pl-[0.1rem] text-xs text-body" data-testid="logo-subtext">
          <i>{subtext}</i>
        </div>
      )}
    </span>
  );
};
