type LogoProps = {
  title?: string;
  subtext?: string;
  image?: string;
  onClick?: () => void;
};

export const Logo = ({ title = "Article Collections", subtext, image, onClick }: LogoProps) => {
  return (
    <span
      className="blog-header font-['Merriweather',serif] text-xl leading-none text-[#2485bd] hover:no-underline"
      onClick={onClick}
      role={onClick ? "button" : undefined}
    >
      {image ? <img className="h-10 p-0" src={image} alt={title} /> : <b>{title}</b>}
      {subtext && (
        <div className="pt-[0.2rem] pl-[0.1rem] text-xs text-[#080808]" data-testid="logo-subtext">
          <i>{subtext}</i>
        </div>
      )}
    </span>
  );
};
