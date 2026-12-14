import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResolvedTheme } from "@/hooks/useResolvedTheme";
import { useThemeStore } from "@/stores/themeStore";

export function ThemeToggle() {
  const resolved = useResolvedTheme();
  const setMode = useThemeStore((s) => s.setMode);

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setMode(resolved === "dark" ? "light" : "dark")}
      className="rounded-xl"
    >
      {resolved === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </Button>
  );
}
