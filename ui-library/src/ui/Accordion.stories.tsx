import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "storybook/test";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";

const ITEMS = [
  { value: "what", question: "What is zJournal?", answer: "A content editing tool to start your own journal quickly." },
  { value: "where", question: "Where do the articles come from?", answer: "They're written in the admin editor." },
  { value: "how", question: "How does it run?", answer: "A React front end with a choice of Node, Python, PHP or Java back ends." },
];

const meta = {
  title: "Library/UI/Accordion",
  component: Accordion,
  args: { type: "multiple" },
  render: (args) => (
    <Accordion {...args}>
      {ITEMS.map(({ value, question, answer }) => (
        <AccordionItem value={value} key={value}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent>{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Multiple: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: ITEMS[0].question }));
    await userEvent.click(canvas.getByRole("button", { name: ITEMS[1].question }));
    expect(canvas.getByText(ITEMS[0].answer)).toBeVisible();
    expect(canvas.getByText(ITEMS[1].answer)).toBeVisible();
  },
};

export const SingleCollapsible: Story = {
  args: { type: "single", collapsible: true } as never,
};

export const Flush: Story = {
  args: { flush: true },
};
