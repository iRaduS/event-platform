import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"
import type * as React from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

// Edited after generation: no next-themes; toasts read the active theme's tokens instead.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--surface-3)",
          "--normal-text": "var(--text)",
          "--normal-border": "var(--line-strong)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-sans",
          description: "!text-fg-2",
          actionButton: "!bg-accent !text-on-accent !font-bold !rounded-full !min-h-11 !px-3.5",
          cancelButton: "!bg-transparent !text-fg !border !border-line-strong !rounded-full !min-h-11 !px-3",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
