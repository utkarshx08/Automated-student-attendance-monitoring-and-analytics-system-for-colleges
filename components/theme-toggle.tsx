"use client"

import * as React from "react"
import { Check, Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun, iconClass: "text-amber-500" },
  { value: "dark", label: "Dark", icon: Moon, iconClass: "text-sky-400" },
  { value: "system", label: "System", icon: Monitor, iconClass: "text-muted-foreground" },
] as const

export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme, theme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        disabled
        aria-label="Toggle theme"
        className={cn(
          "h-9 w-9 rounded-lg border-border/80 bg-card/80 text-muted-foreground shadow-xs",
          className
        )}
      >
        <Sun className="h-4 w-4 opacity-50" />
      </Button>
    )
  }

  const activeTheme = theme ?? "system"
  const isDark = resolvedTheme === "dark"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Change theme (current: ${activeTheme})`}
          title={`Theme: ${activeTheme.charAt(0).toUpperCase() + activeTheme.slice(1)}`}
          className={cn(
            "relative h-9 w-9 rounded-lg border-border/80 bg-card text-foreground shadow-xs transition-all duration-200 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
            className
          )}
        >
          <Sun
            className={cn(
              "h-4 w-4 text-amber-500 transition-all duration-300",
              isDark ? "-rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
            )}
          />
          <Moon
            className={cn(
              "absolute h-4 w-4 text-sky-400 transition-all duration-300",
              isDark ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
            )}
          />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-40 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
      >
        <DropdownMenuLabel className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Appearance
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/70" />
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon
          const isSelected = activeTheme === option.value
          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => setTheme(option.value)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors",
                isSelected
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-popover-foreground hover:bg-accent/60"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={cn("h-4 w-4", option.iconClass)} />
                <span>{option.label}</span>
              </span>
              {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ThemeToggle
