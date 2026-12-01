import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent whitespace-nowrap transition-[filter,background-color,border-color] outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "type-button bg-accent text-on-accent hover:brightness-[1.06]",
        secondary:
          "type-button border-line-strong bg-transparent text-fg hover:bg-surface-3",
        ghost: "font-semibold text-fg hover:bg-surface-3",
        link: "font-semibold text-fg underline underline-offset-4",
      },
      size: {
        sm: "min-h-11 px-4 text-sm",
        md: "min-h-[52px] px-6 text-(length:--btn-size)",
        lg: "min-h-14 gap-2.5 px-7 text-base",
        icon: "size-11",
        inline: "min-h-11 px-0.5 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
