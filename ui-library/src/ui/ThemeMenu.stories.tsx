import type { Meta, StoryObj } from "@storybook/react";

import { ThemeMenu } from "./theme";

// Switches the whole page (and so this Storybook) between light and dark, and remembers it.
const meta = {
  title: "Library/UI/ThemeMenu",
  component: ThemeMenu,
} satisfies Meta<typeof ThemeMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
