"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button, Tooltip } from "@heroui/react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Tooltip delay={400}>
      <Tooltip.Trigger>
        <Button
          isIconOnly
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          variant="ghost"
          size="sm"
          className="text-muted hover:text-foreground"
          onPress={() => setTheme(isDark ? "light" : "dark")}
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Content showArrow>
        {isDark ? "Light mode" : "Dark mode"}
      </Tooltip.Content>
    </Tooltip>
  );
}
