import React from "react";

import { Sheet, SheetContent } from "../../ui/overlays";

type SidePanelProps = {
  /** What the panel shows. It is open while there is content. */
  pageContent: React.ReactElement | null | false;
  /** Called with false when the user closes the panel (close button, Escape or a click outside). */
  onOpenChange?: (open: boolean) => void;
  /** Names the panel for screen readers. */
  title?: string;
};

// The editor's side panel, sliding in from the right.
export default function SidePanelContainer({ pageContent, onOpenChange, title = "Edit component" }: SidePanelProps) {
  return (
    <Sheet open={Boolean(pageContent)} onOpenChange={onOpenChange}>
      <SheetContent title={title} hideTitle>
        {pageContent}
      </SheetContent>
    </Sheet>
  );
}
