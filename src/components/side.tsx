import React from "react";
import { Sheet, SheetDescription, SheetFooter, SheetHeader, SheetPanel, SheetPopup, SheetTitle } from "@use-stall/ui";

type Props = {
  open: boolean;
  close: () => void;
  title: string;
  description: string;
  footer: React.ReactNode;
  children: React.ReactNode;
};

const Side = ({ open, close, title, description, footer, children }: Props) => (
  <Sheet open={open} onOpenChange={(next) => !next && close()}>
    <SheetPopup side="right" variant="inset">
      <SheetHeader>
        <SheetTitle>{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </SheetHeader>
      <SheetPanel>{children}</SheetPanel>
      {footer && <SheetFooter>{footer}</SheetFooter>}
    </SheetPopup>
  </Sheet>
);

export default Side;
