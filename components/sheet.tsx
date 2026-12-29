"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";

/** Responsive drawer: bottom sheet on mobile, right side panel on desktop. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] animate-in fade-in duration-150" />
        <Dialog.Content
          className={cn(
            "fixed z-50 bg-surface text-fg border-border shadow-2xl flex flex-col max-h-[90dvh] lg:max-h-dvh",
            "inset-x-0 bottom-0 rounded-t-3xl border-t lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[440px] lg:rounded-t-none lg:rounded-l-3xl lg:border-t-0 lg:border-l",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border">
            <div>
              <Dialog.Title className="text-lg font-medium leading-tight">{title}</Dialog.Title>
              {description && <Dialog.Description className="text-xs text-muted mt-0.5">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-fg transition-colors">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5 pb-safe">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
