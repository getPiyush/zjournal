import { useEffect, useRef, useState } from "react";
import { CircleCheck, TriangleAlert, X } from "lucide-react";
import { cn } from "@zjournal/ui-library";
import { Notice, subscribe } from "../datastore/notifications";

// Success messages fade on their own. Errors stay until dismissed, so they aren't missed.
const SUCCESS_TIMEOUT_MS = 4000;
const MAX_VISIBLE = 4;

export default function Toasts() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = (id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setNotices((current) => current.filter((notice) => notice.id !== id));
  };

  useEffect(() => {
    const pending = timers.current;
    const unsubscribe = subscribe((notice) => {
      setNotices((current) => [...current, notice].slice(-MAX_VISIBLE));
      if (notice.kind === "success") {
        pending.set(notice.id, setTimeout(() => dismiss(notice.id), SUCCESS_TIMEOUT_MS));
      }
    });
    return () => {
      unsubscribe();
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  return (
    <div className="fixed top-0 right-0 z-[1090] flex flex-col gap-3 p-4">
      {notices.map((notice) => (
        <div
          key={notice.id}
          className={cn(
            "w-[350px] max-w-full rounded-md text-sm text-white shadow-lg",
            notice.kind === "success" ? "bg-success" : "bg-danger"
          )}
          role={notice.kind === "error" ? "alert" : "status"}
          aria-live={notice.kind === "error" ? "assertive" : "polite"}
          aria-atomic="true"
        >
          <div className="flex items-center">
            <div className="flex-1 p-3">
              {notice.kind === "success" ? (
                <CircleCheck aria-hidden="true" className="mr-2 inline size-4 align-[-0.125em]" />
              ) : (
                <TriangleAlert aria-hidden="true" className="mr-2 inline size-4 align-[-0.125em]" />
              )}
              {notice.message}
            </div>
            <button
              type="button"
              className="m-auto mr-2 inline-flex size-8 items-center justify-center rounded-md opacity-75 hover:opacity-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              aria-label="Dismiss"
              onClick={() => dismiss(notice.id)}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
