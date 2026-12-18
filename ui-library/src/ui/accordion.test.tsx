import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";

const renderAccordion = (printClosed = false) =>
  render(
    <Accordion type="multiple">
      {["One", "Two"].map((name) => (
        <AccordionItem value={name} key={name}>
          <AccordionTrigger headingAs="h4" headingId={`${name}-heading`}>
            {name}
          </AccordionTrigger>
          <AccordionContent printClosed={printClosed}>Body of {name}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );

describe("Accordion", () => {
  test("puts each button in a heading of the chosen level, and opens several at once", async () => {
    renderAccordion();
    const one = screen.getByRole("button", { name: "One" });
    const two = screen.getByRole("button", { name: "Two" });

    expect(screen.getByRole("heading", { level: 4, name: "One" })).toHaveAttribute("id", "One-heading");
    expect(screen.queryByText("Body of One")).toBeNull();

    await userEvent.click(one);
    await userEvent.click(two);
    expect(one).toHaveAttribute("aria-expanded", "true");
    expect(two).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "One" })).toHaveTextContent("Body of One");
  });

  test("arrow keys move between the rows", async () => {
    renderAccordion();
    screen.getByRole("button", { name: "One" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Two" })).toHaveFocus();
  });

  test("printClosed keeps closed panels in the page, hidden on screen but printed", () => {
    renderAccordion(true);
    const body = screen.getByText("Body of One").closest("[data-state]")!;
    expect(body).toHaveAttribute("data-state", "closed");
    expect(body).toHaveClass("data-[state=closed]:hidden", "print:block!");
  });
});
