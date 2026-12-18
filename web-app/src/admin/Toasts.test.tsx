import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { notifyError, notifySuccess } from "../datastore/notifications";
import Toasts from "./Toasts";

// The notices on screen, oldest first (Radix Toast lists them in a labelled region).
const shownToasts = () => {
  const region = screen.getByRole("region", { name: /Notifications/ });
  return within(region).queryAllByRole("listitem");
};

describe("admin Toasts", () => {
  afterEach(() => jest.useRealTimers());

  test("shows a success message and hides it after a few seconds", () => {
    jest.useFakeTimers();
    render(<Toasts />);

    act(() => notifySuccess("Article saved"));
    expect(shownToasts()).toHaveLength(1);
    expect(shownToasts()[0]).toHaveTextContent("Article saved");

    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(shownToasts()).toHaveLength(0);
  });

  test("keeps an error until it's dismissed", async () => {
    jest.useFakeTimers();
    render(<Toasts />);

    act(() => notifyError("Couldn't save the article", new Error("No item with that id")));
    act(() => {
      jest.advanceTimersByTime(60000);
    });
    expect(shownToasts()).toHaveLength(1);
    expect(shownToasts()[0]).toHaveTextContent("Couldn't save the article: No item with that id");

    jest.useRealTimers();
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(shownToasts()).toHaveLength(0);
  });

  test("Escape dismisses the focused notice", async () => {
    render(<Toasts />);

    act(() => notifyError("Couldn't save the article"));
    shownToasts()[0].focus();
    await userEvent.keyboard("{Escape}");
    expect(shownToasts()).toHaveLength(0);
  });

  test("reads errors out at once and successes politely", async () => {
    render(<Toasts />);

    act(() => {
      notifyError("Couldn't save the article");
      notifySuccess("Article saved");
    });

    // Radix announces on the next animation frame, from its own live regions.
    const announcement = (text: string) =>
      screen.queryAllByRole("status").find((el) => el.textContent?.includes(text));
    await waitFor(() => expect(announcement("Couldn't save")).toHaveAttribute("aria-live", "assertive"));
    expect(announcement("Article saved")).toHaveAttribute("aria-live", "polite");
  });

  test("shows at most four at once, newest last", () => {
    render(<Toasts />);

    act(() => {
      for (let i = 1; i <= 6; i++) notifyError(`Error ${i}`);
    });

    expect(shownToasts().map((toast) => toast.textContent)).toEqual(["Error 3", "Error 4", "Error 5", "Error 6"]);
  });

  test("stops listening once unmounted", () => {
    const { unmount } = render(<Toasts />);
    unmount();

    expect(() => act(() => notifyError("after unmount"))).not.toThrow();
  });
});
