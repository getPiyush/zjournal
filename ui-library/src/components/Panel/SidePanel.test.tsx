import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import SidePanel from "./SidePanel";

describe("SidePanel", () => {
  test("renders the Categories panel when selected and open", () => {
    // Category links are router links.
    render(
      <MemoryRouter>
        <SidePanel open selectedPage="categories" categories={["Product"]} startDate="2024-01-01T00:00:00" />
      </MemoryRouter>
    );
    expect(screen.getByRole("dialog", { name: "Categories" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Product" })).toBeInTheDocument();
  });

  test("renders the Blogs panel when selected and open", () => {
    render(<SidePanel open selectedPage="blogs" categories={[]} startDate="2024-01-01T00:00:00" />);
    expect(screen.getByRole("dialog", { name: "Archive" })).toBeInTheDocument();
    expect(screen.getByText("By month")).toBeInTheDocument();
  });

  test("renders nothing while closed", () => {
    render(<SidePanel selectedPage="blogs" categories={[]} startDate="2024-01-01T00:00:00" />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("renders nothing when there is no selected page", () => {
    render(<SidePanel open categories={["Product"]} startDate="2024-01-01T00:00:00" />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test.each([
    ["the close button", () => userEvent.click(screen.getByRole("button", { name: "Close" }))],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("asks to close via %s", async (_, close) => {
    const onOpenChange = jest.fn();
    render(
      <SidePanel open onOpenChange={onOpenChange} selectedPage="blogs" categories={[]} startDate="2024-01-01T00:00:00" />
    );
    await close();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("picking a category navigates and asks to close", async () => {
    const onOpenChange = jest.fn();
    render(
      <MemoryRouter initialEntries={["/web/home"]}>
        <SidePanel
          open
          onOpenChange={onOpenChange}
          selectedPage="categories"
          categories={["Design"]}
          startDate="2024-01-01T00:00:00"
        />
        <Routes>
          <Route path="/web/articles" element={<p>Design articles</p>} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    );
    await userEvent.click(screen.getByRole("link", { name: "Design" }));

    expect(screen.getByText("Design articles")).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
