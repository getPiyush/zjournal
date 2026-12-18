import { useEffect, useState } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastViewport } from "@zjournal/ui-library";
import { Notice, subscribe } from "../datastore/notifications";

// Success messages fade on their own (Radix pauses the countdown while the pointer or focus is on
// one). Errors stay until dismissed, so they aren't missed.
const SUCCESS_TIMEOUT_MS = 4000;
const MAX_VISIBLE = 4;

// A closed notice stays in the list until the next one arrives, so Radix can play its exit.
type ShownNotice = Notice & { open: boolean };

export default function Toasts() {
  const [notices, setNotices] = useState<ShownNotice[]>([]);

  const close = (id: number) =>
    setNotices((current) => current.map((notice) => (notice.id === id ? { ...notice, open: false } : notice)));

  useEffect(
    () =>
      subscribe((notice) =>
        setNotices((current) =>
          [...current.filter(({ open }) => open), { ...notice, open: true }].slice(-MAX_VISIBLE)
        )
      ),
    []
  );

  return (
    <ToastProvider swipeDirection="right" label="Notification">
      {notices.map((notice) => {
        const isError = notice.kind === "error";
        const Icon = isError ? TriangleAlert : CircleCheck;
        return (
          <Toast
            key={notice.id}
            variant={isError ? "danger" : "success"}
            // Errors interrupt a screen reader; successes wait their turn.
            type={isError ? "foreground" : "background"}
            duration={isError ? Infinity : SUCCESS_TIMEOUT_MS}
            open={notice.open}
            onOpenChange={(open) => !open && close(notice.id)}
          >
            <ToastDescription>
              <Icon aria-hidden="true" className="mr-2 inline size-4 align-[-0.125em]" />
              {notice.message}
            </ToastDescription>
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport label="Notifications ({hotkey})" />
    </ToastProvider>
  );
}
