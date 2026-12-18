import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Link } from "react-router-dom";

import Button from "./Button";

describe("Button", () => {
  test("renders its children as a button, primary by default", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("bg-primary", "text-white");
  });

  test("applies the variant and size given", () => {
    render(
      <Button variant="outline-secondary" size="sm">
        Cancel
      </Button>
    );
    const button = screen.getByRole("button", { name: "Cancel" });
    expect(button).toHaveClass("text-secondary", "text-sm");
    expect(button).not.toHaveClass("bg-primary");
  });

  test("lets a later class override the variant's", () => {
    render(<Button className="px-0">Plain</Button>);
    const button = screen.getByRole("button", { name: "Plain" });
    expect(button).toHaveClass("px-0");
    expect(button).not.toHaveClass("px-3");
  });

  test("calls onClick when clicked", async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("styles its child instead with asChild, e.g. a router link", () => {
    render(
      <MemoryRouter>
        <Button asChild variant="secondary">
          <Link to="/home">Home</Link>
        </Button>
      </MemoryRouter>
    );
    const link = screen.getByRole("link", { name: "Home" });
    expect(link).toHaveAttribute("href", "/home");
    expect(link).toHaveClass("bg-secondary");
  });
});
