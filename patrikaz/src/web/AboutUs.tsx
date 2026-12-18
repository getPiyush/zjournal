import { useEffect, useState, type ReactNode } from "react";
import { applicationProperties } from "../ApplicationConstants";
import { useJournal } from "../datastore/contexts/JournalContext";
import { loadUiLibrary } from "../remotes/uiLibraryModule";

export default function AboutUs() {
  window.document.title = `About - ${applicationProperties.title}`;
  const { state: jState } = useJournal();
  const [parsedContent, setParsedContent] = useState<ReactNode>(null);

  useEffect(() => {
    if (jState.journal.aboutUs === "" || !jState.journal.aboutUs) {
      setParsedContent(null);
      return;
    }
    let cancelled = false;
    loadUiLibrary().then(({ parsex }) => {
      if (!cancelled) setParsedContent(parsex(jState.journal.aboutUs as string));
    });
    return () => {
      cancelled = true;
    };
  }, [jState.journal.aboutUs]);

  return (
    <div className="about-us pz:m-auto pz:min-h-[93vh] pz:w-full pz:max-w-[1024px] pz:min-w-[200px] pz:px-8 pz:pt-[100px] pz:pb-8">
      {parsedContent}
    </div>
  );
}
