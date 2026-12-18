import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("../../datastore/actions/ContactActions", () => ({
  getContactsDB: jest.fn(),
}));

import { Contacts } from "./Contacts";
import { AllProviders } from "../../testUtils/renderWithProviders";
import { getContactsDB } from "../../datastore/actions/ContactActions";

describe("admin Contacts", () => {
  test("fetches contacts on mount and shows the total count", () => {
    render(
      <AllProviders>
        <Contacts />
      </AllProviders>
    );

    expect(getContactsDB).toHaveBeenCalledWith(expect.any(Function));
    expect(screen.getByRole("heading", { name: /1 Total/ })).toBeInTheDocument();
  });

  test("opens a contact to show a visitor's comment as plain text, never as HTML", async () => {
    const comment = '<img src="x" onerror="alert(1)"><b>hi</b>\nsecond line';
    (getContactsDB as jest.Mock).mockImplementation((dispatch) =>
      dispatch({
        type: "get_contacts_success",
        value: [{ name: "Eve", email: "eve@example.com", phone: "123", comment, createdAt: new Date() }],
      })
    );

    act(() => {
      render(
        <AllProviders>
          <Contacts />
        </AllProviders>
      );
    });

    // Collapsed panels say so; a closed panel's text isn't in the page.
    const toggle = screen.getByRole("button", { name: /Eve/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/second line/)).toBeNull();

    // Opening shows the panel, labelled by its own header.
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    expect(panel).toHaveAttribute("role", "region");
    expect(document.getElementById(panel.getAttribute("aria-labelledby")!)).toContainElement(toggle);

    const commentBox = within(panel).getByText(/second line/);
    expect(commentBox.textContent).toBe(comment);
    expect(commentBox).toHaveStyle({ whiteSpace: "pre-wrap" });
    expect(commentBox.querySelector("img, b")).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });
});
