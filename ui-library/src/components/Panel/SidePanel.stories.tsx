import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import SidePanel from "./SidePanel";

const meta = {
  title: "Library/Panel/SidePanel",
  component: SidePanel,
} satisfies Meta<typeof SidePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Categories: Story = {
  args: {
    open: true,
    selectedPage: "categories",
    categories: ["Product", "Design", "Engineering"],
    startDate: "2024-01-01",
  },
  // The panel renders into document.body, outside the story's canvas.
  play: async () => {
    expect(within(document.body).getByRole("dialog", { name: "Categories" })).toBeInTheDocument();
  },
};

export const Blogs: Story = {
  args: {
    open: true,
    selectedPage: "blogs",
    categories: [],
    startDate: "2024-01-01",
  },
  play: async () => {
    expect(within(document.body).getByRole("dialog", { name: "Archive" })).toBeInTheDocument();
  },
};

export const NoSelection: Story = {
  args: {
    open: true,
    categories: ["Product"],
    startDate: "2024-01-01",
  },
  play: async () => {
    expect(within(document.body).queryByRole("dialog")).toBeNull();
  },
};
