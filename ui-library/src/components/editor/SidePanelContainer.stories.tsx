import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import SidePanelContainer from "./SidePanelContainer";

const meta = {
  title: "Library/Editor/SidePanelContainer",
  component: SidePanelContainer,
} satisfies Meta<typeof SidePanelContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { pageContent: <div>Editor Panel</div> },
  // The panel renders into document.body, outside the story's canvas.
  play: async () => {
    const page = within(document.body);
    expect(page.getByRole("dialog", { name: "Edit component" })).toHaveTextContent("Editor Panel");
  },
};

export const Empty: Story = {
  args: { pageContent: null },
  play: async () => {
    expect(within(document.body).queryByRole("dialog")).toBeNull();
  },
};
