import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("../../datastore/actions/ArticleActions", () => ({
  addArticleToDB: jest.fn(),
  updateArticleinDB: jest.fn(),
}));

import ArticleContainer from "./ArticleContainer";
import { renderWithProviders } from "../../testUtils/renderWithProviders";
import { addArticleToDB, updateArticleinDB } from "../../datastore/actions/ArticleActions";
import { defaultArticle } from "../../ApplicationConstants";

describe("admin ArticleContainer", () => {
  // Edits are backed up to localStorage; start every test without a leftover backup.
  beforeEach(() => localStorage.clear());

  test("starts in edit mode for a new article", () => {
    renderWithProviders(<ArticleContainer inArticle={defaultArticle} setOutArticle={jest.fn()} />, {
      route: "/admin/editor",
    });

    expect(screen.getByPlaceholderText("This is a sample title")).toBeInTheDocument();
  });

  test("switches to preview after adding content and clicking Preview", async () => {
    const setOutArticle = jest.fn();
    renderWithProviders(<ArticleContainer inArticle={defaultArticle} setOutArticle={setOutArticle} />, {
      route: "/admin/editor",
    });

    await userEvent.type(
      screen.getByPlaceholderText("This is a sample title"),
      "My draft article"
    );
    await userEvent.click(screen.getByRole("button", { name: /Add$/ }));
    await userEvent.click(screen.getByRole("button", { name: /Preview/ }));

    expect(setOutArticle).toHaveBeenCalledWith(
      expect.objectContaining({ title: "My draft article" })
    );
    expect(
      screen.getByRole("heading", { name: "My draft article" })
    ).toBeInTheDocument();
  });

  describe("unsaved changes", () => {
    let confirmSpy: jest.SpyInstance;

    beforeEach(() => {
      confirmSpy = jest.spyOn(window, "confirm");
    });
    afterEach(() => confirmSpy.mockRestore());

    const renderEditor = () =>
      renderWithProviders(<ArticleContainer inArticle={defaultArticle} setOutArticle={jest.fn()} />, {
        route: "/admin/editor",
      });

    test("leaves without asking when nothing changed", async () => {
      const { router } = renderEditor();

      await act(() => router.navigate("/admin/categories"));

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(router.state.location.pathname).toBe("/admin/categories");
    });

    test("asks before leaving with unsaved edits, and stays if cancelled", async () => {
      confirmSpy.mockReturnValue(false);
      const { router } = renderEditor();
      await userEvent.type(screen.getByPlaceholderText("This is a sample title"), "Draft");

      await act(() => router.navigate("/admin/categories"));

      expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("unsaved changes"));
      expect(router.state.location.pathname).toBe("/admin/editor");
      expect(screen.getByPlaceholderText("This is a sample title")).toHaveValue("Draft");
    });

    test("leaves when the admin confirms", async () => {
      confirmSpy.mockReturnValue(true);
      const { router } = renderEditor();
      await userEvent.type(screen.getByPlaceholderText("This is a sample title"), "Draft");

      await act(() => router.navigate("/admin/categories"));

      expect(router.state.location.pathname).toBe("/admin/categories");
    });

    test("warns on closing the tab only while there are unsaved edits", async () => {
      renderEditor();
      const unloadEvent = () => {
        const event = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(event);
        return event;
      };

      expect(unloadEvent().defaultPrevented).toBe(false);

      await userEvent.type(screen.getByPlaceholderText("This is a sample title"), "Draft");
      expect(unloadEvent().defaultPrevented).toBe(true);
    });

    test("stops asking once the article is saved, and saving again doesn't duplicate it", async () => {
      // Stand in for the API: report the created article back through the store.
      (addArticleToDB as jest.Mock).mockImplementation((dispatch, article) => {
        dispatch({ type: "add_article_loading" });
        dispatch({ type: "add_article_success", value: { ...article, id: "new-id", origin: "server" } });
      });
      const { router } = renderEditor();

      await userEvent.type(screen.getByPlaceholderText("This is a sample title"), "Draft");
      await userEvent.click(screen.getByRole("button", { name: /Add$/ }));
      await userEvent.click(screen.getByRole("button", { name: /Preview/ }));
      await userEvent.click(screen.getByRole("button", { name: /Add Article/ }));

      expect(addArticleToDB).toHaveBeenCalledTimes(1);
      // The editor now holds the created article, so the next save is an update.
      expect(screen.getByRole("button", { name: /Update Article/ })).toBeInTheDocument();
      await act(() => router.navigate("/admin/categories"));
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(router.state.location.pathname).toBe("/admin/categories");
    });
  });

  describe("local backup of unsaved edits", () => {
    const article = { ...defaultArticle, id: "a-1", title: "Saved title", origin: "server" as const };
    const renderArticle = () =>
      renderWithProviders(<ArticleContainer inArticle={article} setOutArticle={jest.fn()} />, {
        route: "/admin/editor?id=a-1",
      });
    const titleBox = () => screen.getByPlaceholderText("This is a sample title");

    test("offers no restore when there's no backup", () => {
      renderArticle();
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });

    test("restores edits left behind by an earlier visit (e.g. the session expired)", async () => {
      const first = renderArticle();
      await userEvent.type(titleBox(), " edited");
      // The editor disappears without the admin choosing to leave, as on sign-out.
      first.unmount();

      renderArticle();
      expect(titleBox()).toHaveValue("Saved title");
      await userEvent.click(screen.getByRole("button", { name: /Restore unsaved changes/ }));

      expect(titleBox()).toHaveValue("Saved title edited");
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });

    test("discarding drops the backup", async () => {
      const first = renderArticle();
      await userEvent.type(titleBox(), " edited");
      first.unmount();

      const second = renderArticle();
      await userEvent.click(screen.getByRole("button", { name: "Discard" }));
      expect(titleBox()).toHaveValue("Saved title");
      second.unmount();

      renderArticle();
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });

    test("leaving on purpose drops the backup", async () => {
      const confirmSpy = jest.spyOn(window, "confirm").mockReturnValue(true);
      const { router, unmount } = renderArticle();
      await userEvent.type(titleBox(), " edited");

      await act(() => router.navigate("/admin/categories"));
      unmount();
      confirmSpy.mockRestore();

      renderArticle();
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });

    test("creating a new article drops its backup", async () => {
      (addArticleToDB as jest.Mock).mockImplementation((dispatch, created) => {
        dispatch({ type: "add_article_loading" });
        dispatch({ type: "add_article_success", value: created });
      });
      const renderNew = () =>
        renderWithProviders(<ArticleContainer inArticle={defaultArticle} setOutArticle={jest.fn()} />, {
          route: "/admin/editor",
        });
      const first = renderNew();
      await userEvent.type(titleBox(), "Brand new");
      await userEvent.click(screen.getByRole("button", { name: /Add$/ }));
      await userEvent.click(screen.getByRole("button", { name: /Preview/ }));
      await userEvent.click(screen.getByRole("button", { name: /Add Article/ }));
      first.unmount();

      renderNew();
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });

    test("saving drops the backup", async () => {
      (updateArticleinDB as jest.Mock).mockImplementation((dispatch, saved) => {
        dispatch({ type: "update_article_loading" });
        dispatch({ type: "update_article_success", value: saved });
      });
      const first = renderArticle();
      await userEvent.type(titleBox(), " edited");
      // Preview needs some content.
      await userEvent.click(screen.getByRole("button", { name: /Add$/ }));
      await userEvent.click(screen.getByRole("button", { name: /Preview/ }));
      await userEvent.click(screen.getByRole("button", { name: /Update Article/ }));
      expect(updateArticleinDB).toHaveBeenCalledTimes(1);
      // Nothing is left unsaved, so leaving doesn't ask.
      const confirmSpy = jest.spyOn(window, "confirm");
      await act(() => first.router.navigate("/admin/categories"));
      expect(confirmSpy).not.toHaveBeenCalled();
      confirmSpy.mockRestore();
      first.unmount();

      renderArticle();
      expect(screen.queryByRole("button", { name: /Restore unsaved changes/ })).not.toBeInTheDocument();
    });
  });
});
