import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import Header from "./Header";

describe("admin Header", () => {
  test("marks the link matching the current route as active", () => {
    render(
      <MemoryRouter initialEntries={["/admin/templates"]}>
        <Header onLogout={jest.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Templates" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Categories" })).not.toHaveAttribute("aria-current");
  });

  test("links to the Article Generator page", () => {
    render(
      <MemoryRouter initialEntries={["/admin/generator"]}>
        <Header onLogout={jest.fn()} />
      </MemoryRouter>
    );

    const link = screen.getByRole("link", { name: "Article Generator" });
    expect(link).toHaveAttribute("href", "/admin/generator");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  test("confirms and calls onLogout", async () => {
    const onLogout = jest.fn();
    render(
      <MemoryRouter initialEntries={["/admin/categories"]}>
        <Header onLogout={onLogout} />
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole("button", { name: /Logout/ }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: /Logout/ }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
