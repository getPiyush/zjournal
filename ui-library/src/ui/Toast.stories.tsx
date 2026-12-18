import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { expect, screen, userEvent, within } from "storybook/test";

import { Button } from "./button";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastVariant, ToastViewport } from "./toast";

type Shown = { id: number; variant: ToastVariant; message: string };

// Buttons that raise notices, to try the timing, hover pause, swipe and F8.
function ToastDemo() {
  const [toasts, setToasts] = useState<Shown[]>([]);
  const add = (variant: ToastVariant, message: string) =>
    setToasts((current) => [...current, { id: Date.now(), variant, message }]);
  const remove = (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id));

  return (
    <ToastProvider swipeDirection="right">
      <Button variant="success" onClick={() => add("success", "Article saved")}>
        Save
      </Button>
      <Button variant="danger" onClick={() => add("danger", "Couldn't save the article")}>
        Fail
      </Button>
      {toasts.map(({ id, variant, message }) => {
        const Icon = variant === "danger" ? TriangleAlert : CircleCheck;
        return (
          <Toast
            key={id}
            variant={variant}
            type={variant === "danger" ? "foreground" : "background"}
            duration={variant === "danger" ? Infinity : 4000}
            onOpenChange={(open) => !open && remove(id)}
          >
            <ToastDescription>
              <Icon aria-hidden="true" className="mr-2 inline size-4 align-[-0.125em]" />
              {message}
            </ToastDescription>
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}

const meta = {
  title: "Library/UI/Toast",
  component: ToastDemo,
} satisfies Meta<typeof ToastDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Notices: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Fail" }));
    // The viewport sits outside the story's canvas.
    const region = within(screen.getByRole("region", { name: /Notifications/ }));
    expect(region.getByText("Couldn't save the article")).toBeInTheDocument();
    await userEvent.click(region.getByRole("button", { name: "Dismiss" }));
  },
};
