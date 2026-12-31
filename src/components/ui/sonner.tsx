"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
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
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-md)",
          "--success-bg": "var(--status-ok-bg)",
          "--success-border": "var(--status-ok-border)",
          "--success-text": "var(--status-ok)",
          "--warning-bg": "var(--status-warn-bg)",
          "--warning-border": "var(--status-warn-border)",
          "--warning-text": "var(--status-warn)",
          "--error-bg": "var(--status-err-bg)",
          "--error-border": "var(--status-err-border)",
          "--error-text": "var(--status-err)",
          "--info-bg": "var(--status-info-bg)",
          "--info-border": "var(--status-info-border)",
          "--info-text": "var(--status-info)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
