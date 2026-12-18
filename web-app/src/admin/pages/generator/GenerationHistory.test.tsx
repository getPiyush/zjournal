import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

jest.mock("../../../datastore/generatorApi", () => ({
  ...jest.requireActual("../../../datastore/generatorApi"),
  getGenerationHistoryAPI: jest.fn(),
  getGenerationDayAPI: jest.fn(),
}));

import GenerationHistory from "./GenerationHistory";
import { getGenerationDayAPI, getGenerationHistoryAPI } from "../../../datastore/generatorApi";
import { GenerationDate, GenerationDay } from "./types";

const dates: GenerationDate[] = [
  {
    date: "2026-10-28",
    runs: 2,
    articles: 3,
    categories: [
      { category: "Space", count: 2 },
      { category: "Art", count: 1 },
    ],
  },
  { date: "2026-10-27", runs: 1, articles: 0, categories: [] },
];

const day: GenerationDay = {
  date: "2026-10-28",
  runs: 2,
  categories: [
    {
      category: "Space",
      articles: [
        {
          id: "a1",
          title: "Moon &amp; Mars",
          category: "Space",
          sourceUrl: "https://example.com/moon",
          ranAt: "2026-10-28T09:15:00+05:30",
          path: "server/node/db.json",
          backend: "node",
        },
        {
          id: "a2",
          title: "Comets",
          category: "Space",
          sourceUrl: null,
          ranAt: null,
          path: "article-generator/generated_articles.json",
          backend: null,
        },
      ],
    },
    {
      category: "Art",
      articles: [
        {
          id: "b1",
          title: "Murals",
          category: "Art",
          sourceUrl: "https://example.com/murals",
          ranAt: null,
          path: "article-generator/generated_articles.json",
          backend: null,
        },
      ],
    },
  ],
};

const renderHistory = (refreshKey?: string) =>
  render(
    <MemoryRouter>
      <GenerationHistory refreshKey={refreshKey} />
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  (getGenerationHistoryAPI as jest.Mock).mockResolvedValue(dates);
  (getGenerationDayAPI as jest.Mock).mockResolvedValue(day);
});

describe("GenerationHistory", () => {
  test("lists each date with its runs, article count and categories", async () => {
    renderHistory();

    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("2");
    expect(rows[1]).toHaveTextContent("Space 2");
    expect(rows[1]).toHaveTextContent("Art 1");
    expect(rows[2]).toHaveTextContent("none");
    expect(getGenerationDayAPI).not.toHaveBeenCalled();
  });

  test("clicking a date lists its articles by category, and clicking again closes it", async () => {
    renderHistory();

    // Only the date toggles have aria-expanded (the category chips don't); the first is the newest date.
    const [toggle] = await screen.findAllByRole("button", { expanded: false });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(getGenerationDayAPI).toHaveBeenCalledWith("2026-10-28");

    const space = await screen.findByRole("region", { name: "Space" });
    const moon = within(space).getByRole("link", { name: "Moon & Mars" });
    expect(moon).toHaveAttribute("href", "https://example.com/moon");
    expect(moon).toHaveAttribute("target", "_blank");
    expect(within(space).getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/admin/editor?id=a1");
    expect(within(space).getByText("Comets")).toBeInTheDocument();
    expect(within(space).getAllByRole("link", { name: "Edit" })).toHaveLength(1);

    const art = screen.getByRole("region", { name: "Art" });
    expect(within(art).getByRole("link", { name: "Murals" })).toBeInTheDocument();

    await userEvent.click(toggle);
    expect(screen.queryByRole("region", { name: "Space" })).not.toBeInTheDocument();
  });

  test("a category's chip opens its date with just that category, and can show them all again", async () => {
    renderHistory();

    const chip = await screen.findByRole("button", { name: /^Space 2/ });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    expect(chip.querySelector("svg")).not.toBeNull();
    await userEvent.click(chip);

    expect(getGenerationDayAPI).toHaveBeenCalledWith("2026-10-28");
    expect(await screen.findByRole("region", { name: "Space" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Art" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Space 2/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Showing Space only/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show all 2 categories" }));
    expect(screen.getByRole("region", { name: "Art" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Space 2/ })).toHaveAttribute("aria-pressed", "false");

    // Another category's chip switches to it; the same chip again shows them all.
    await userEvent.click(screen.getByRole("button", { name: /^Art 1/ }));
    expect(screen.queryByRole("region", { name: "Space" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Art 1/ }));
    expect(screen.getByRole("region", { name: "Space" })).toBeInTheDocument();
  });

  test("reloads when a run finishes", async () => {
    const { rerender } = renderHistory("run-1");
    await screen.findByRole("table");
    rerender(
      <MemoryRouter>
        <GenerationHistory refreshKey="run-2" />
      </MemoryRouter>
    );
    await waitFor(() => expect(getGenerationHistoryAPI).toHaveBeenCalledTimes(2));
  });

  test("says so when nothing has been recorded, or the server can't be reached", async () => {
    (getGenerationHistoryAPI as jest.Mock).mockResolvedValueOnce([]);
    const { unmount } = renderHistory();
    expect(await screen.findByText(/hasn't recorded any runs/)).toBeInTheDocument();
    unmount();

    (getGenerationHistoryAPI as jest.Mock).mockRejectedValueOnce(new Error("Network Error"));
    renderHistory();
    expect(await screen.findByRole("alert")).toHaveTextContent("Network Error");
  });
});
