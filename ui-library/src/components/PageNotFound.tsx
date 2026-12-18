import { Link } from "react-router-dom";

import { Button } from "../ui/button";

type PageNotFoundProps = {
  onBrowseCategories?: () => void;
  basePath?: string;
};

export const PageNotFound = ({ onBrowseCategories, basePath = "/web" }: PageNotFoundProps) => {
  const linkClicked = () => {
    onBrowseCategories?.();
  };

  return (
    <div className="my-12 px-6 py-12 text-center">
      <h1 className="text-[calc(1.425rem+2.1vw)] font-bold xl:text-[3rem]">404 / Content not Found!</h1>
      <div className="mx-auto lg:w-1/2">
        <p className="mb-6 text-xl font-light">
          It seems like you have hit a wrong article/page or the article is
          suspended permanently/temporarily.
          <br />
          If you are searching for something please change the search text and try again.
          <br/>
          However you can goto another page or try one of below options.
        </p>
        <div className="grid gap-2 sm:flex sm:justify-center">
          <Button asChild size="lg" className="px-6">
            <Link aria-current="page" to={`${basePath}/home`}>
              Go Home
            </Link>
          </Button>
          {/* Opens the host's categories panel. */}
          <Button variant="outline-secondary" size="lg" className="px-6" onClick={linkClicked}>
            Browse Categories
          </Button>
        </div>
      </div>
    </div>
  );
};
