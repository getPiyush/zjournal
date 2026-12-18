import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTrigger,
} from "../../ui/overlays";
import { Button } from "../../ui/button";

type ConfirmationButtonProps = {
  buttonText: string;
  confirmationMessage: string;
  confirmationClick: () => void;
  iconComp: JSX.Element;
  disabled: boolean;
  /** Dialog heading. Defaults to "Please confirm". */
  title?: string;
  /** Label of the confirming button. Defaults to `buttonText`, or "Confirm" when that is empty. */
  confirmText?: string;
  /** Label of the cancelling button. Defaults to "Cancel". */
  cancelText?: string;
};

// A danger button that asks before acting. The dialog (Radix AlertDialog) focuses the safe,
// cancelling choice, closes on Escape, and hands focus back to the button when it closes.
export default function ConfirmationButton({
  buttonText,
  confirmationMessage,
  confirmationClick,
  iconComp,
  disabled,
  title = "Please confirm",
  confirmText,
  cancelText = "Cancel",
}: ConfirmationButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="danger" size="sm" disabled={disabled}>
          {iconComp}
          {buttonText !== "" && ` ${buttonText}`}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent title={title} description={confirmationMessage}>
        <AlertDialogCancel asChild>
          <Button variant="outline-secondary" size="sm">
            {cancelText}
          </Button>
        </AlertDialogCancel>
        <AlertDialogAction asChild>
          <Button variant="danger" size="sm" onClick={confirmationClick}>
            {confirmText ?? (buttonText || "Confirm")}
          </Button>
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  );
}
