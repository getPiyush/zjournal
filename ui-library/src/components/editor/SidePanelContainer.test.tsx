import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import SidePanelContainer from "./SidePanelContainer";

describe("SidePanelContainer", () => {
  test("opens a panel with the given page content", () => {
    render(<SidePanelContainer pageContent={<div>Editor Panel</div>} />);
    expect(screen.getByRole("dialog", { name: "Edit component" })).toHaveTextContent("Editor Panel");
  });

  test("renders nothing when there is no page content", () => {
    render(<SidePanelContainer pageContent={null} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("asks to close on Escape", async () => {
    const onOpenChange = jest.fn();
    render(<SidePanelContainer pageContent={<div>Editor Panel</div>} onOpenChange={onOpenChange} />);
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
