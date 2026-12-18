import { Bug } from "lucide-react";

export default function Footer() {
  return (
    <footer className="pz:mt-auto pz:border-t pz:border-primary/25 pz:bg-[#f8f8f8] pz:py-4">
      <div className="pz:container pz:text-xs">
        <span className="pz:text-muted">&copy; Copyright 2022, nFlow.com</span>
        {process.env.NODE_ENV !== "production" && (
          <span
            title="Note : You are currently seeing development version, you might come across some alpha experiences."
            className="pz:text-[crimson]"
          >
            {" {"}
            <Bug aria-label="Development build" className="pz:inline pz:size-3 pz:fill-current pz:align-[-0.125em]" />
            {"} "}
          </span>
        )}
      </div>
    </footer>
  );
}
