import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

jest.mock("../../datastore/actions/JournalActions", () => ({
  updateJournalinDB: jest.fn(),
}));
jest.mock("../../datastore/actions/ArticleActions", () => ({
  getArticlesByIds: jest.fn(),
}));
jest.mock("../../datastore/actions/QnAActions", () => ({
  getQnAsDB: jest.fn(),
  addQnAToDB: jest.fn(),
  deleteQnAFromDB: jest.fn(),
}));

import Templates from "./Templates";
import { AllProviders } from "../../testUtils/renderWithProviders";

// Same route as AdminContainer gives it, so the :mode param is read as in the app.
const renderTemplates = (route = "/admin/templates") => {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/templates/:mode?",
        element: (
          <AllProviders>
            <Templates />
          </AllProviders>
        ),
      },
      { path: "*", element: <p>Elsewhere</p> },
    ],
    { initialEntries: [route] }
  );
  render(<RouterProvider router={router} />);
  return router;
};

describe("Templates", () => {
  test("defaults to the Home template", () => {
    renderTemplates();
    expect(screen.getByRole("radio", { name: "Home" })).toBeChecked();
    expect(screen.getByRole("heading", { name: "Edit Home Page Template" })).toBeInTheDocument();
  });

  test("opens the template named in the URL", () => {
    renderTemplates("/admin/templates/about");
    expect(screen.getByRole("radio", { name: "About" })).toBeChecked();
    expect(screen.getByRole("heading", { name: "Edit About Page Template" })).toBeInTheDocument();
  });

  test("switches to the QnA template", async () => {
    const router = renderTemplates();

    await userEvent.click(screen.getByRole("radio", { name: "QnA" }));

    expect(router.state.location.pathname).toBe("/admin/templates/qna");
    expect(screen.getByRole("heading", { name: "Edit QnA Page Template" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Q & A Template" })).toBeInTheDocument();
  });

  describe("unsaved changes", () => {
    let confirmSpy: jest.SpyInstance;

    beforeEach(() => {
      confirmSpy = jest.spyOn(window, "confirm");
    });
    afterEach(() => confirmSpy.mockRestore());

    test("switches without asking when nothing changed", async () => {
      renderTemplates();

      await userEvent.click(screen.getByRole("radio", { name: "About" }));

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: "Edit About Page Template" })).toBeInTheDocument();
    });

    test("asks before switching away from an unsaved Home template, and keeps it if cancelled", async () => {
      confirmSpy.mockReturnValue(false);
      const router = renderTemplates();
      await userEvent.type(screen.getByRole("textbox"), "article-1");

      await userEvent.click(screen.getByRole("radio", { name: "About" }));

      expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Home template"));
      expect(router.state.location.pathname).toBe("/admin/templates");
      expect(screen.getByRole("radio", { name: "Home" })).toBeChecked();
      expect(screen.getByRole("textbox")).toHaveValue("article-1");
    });

    test("asks before leaving an unsaved About page for another admin page", async () => {
      confirmSpy.mockReturnValue(true);
      const router = renderTemplates("/admin/templates/about");
      await userEvent.type(screen.getByRole("textbox"), "<p>Draft</p>");

      await act(() => router.navigate("/admin/contacts"));

      expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("About page"));
      expect(screen.getByText("Elsewhere")).toBeInTheDocument();
    });
  });
});
