import { readFileSync } from "fs";
import { join } from "path";
import { themeInitScript } from "@zjournal/ui-library";

// index.html can't import from the library, so it carries a copy of the script that applies the
// saved theme before the first paint. Keep the two in step.
test("index.html applies the saved theme with the library's script", () => {
  const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
  expect(html).toContain(`<script>${themeInitScript}</script>`);
});
