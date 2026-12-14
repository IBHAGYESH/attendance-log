import {
  CheckCircle2,
  ExternalLink,
  Code2,
  Info,
  Monitor,
  Moon,
  Palette,
  Smartphone,
  Sun,
  WifiOff,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BackupSettings } from "@/features/settings/BackupSettings";
import { NotificationSettings } from "@/features/settings/NotificationSettings";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";
import { useThemeStore, type ThemeMode } from "@/stores/themeStore";

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; description: string; icon: LucideIcon }> = [
  { value: "light", label: "Light", description: "Bright and crisp", icon: Sun },
  { value: "dark", label: "Dark", description: "Easy on the eyes", icon: Moon },
  { value: "system", label: "System", description: "Match your device", icon: Monitor },
];

function AppearanceCard() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  return (
    <Card id="appearance">
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Palette className="size-5" />
          </span>
          <div>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how Attendance Log looks on this device.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={mode}
          onValueChange={(value) => setMode(value as ThemeMode)}
          className="grid gap-2 sm:grid-cols-3"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = mode === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all",
                  selected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-card hover:border-primary/30"
                )}
              >
                <RadioGroupItem value={option.value} id={`theme-${option.value}`} />
                <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="block text-[0.7rem] text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}

function PwaCard() {
  const { canInstall, installed, prompting, promptInstall } = usePwaInstall();

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      toast.success("Attendance Log installed", { description: "You can launch it from your app list." });
    } else if (outcome === "dismissed") {
      toast("Install dismissed");
    } else {
      toast("Install prompt unavailable", {
        description: "Use your browser menu → Install app / Add to Home Screen.",
      });
    }
  };

  return (
    <Card id="install">
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Smartphone className="size-5" />
          </span>
          <div>
            <CardTitle>Install as an app</CardTitle>
            <CardDescription>
              Attendance Log is a Progressive Web App. Install it for a full-screen experience,
              offline access, and more reliable background timers.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {installed ? (
            <Badge variant="success">
              <CheckCircle2 className="size-3" />
              Installed
            </Badge>
          ) : (
            <Badge variant="muted">Not installed</Badge>
          )}
          <Badge variant="outline">
            <WifiOff className="size-3" />
            Works offline
          </Badge>
          <Badge variant="outline">Auto-updating app shell</Badge>
        </div>

        {installed ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            You're running the installed app. Updates are downloaded in the background and you'll
            be prompted to reload when a new version is ready.
          </p>
        ) : (
          <>
            {canInstall && (
              <Button onClick={handleInstall} disabled={prompting}>
                <Smartphone className="size-4" />
                {prompting ? "Opening prompt…" : "Install Attendance Log"}
              </Button>
            )}
            {!canInstall && (
              <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">How to install</p>
                <p className="mt-1">
                  On desktop Chrome or Edge, click the install icon in the address bar or open the
                  browser menu and choose <strong>Install Attendance Log</strong>. On iOS Safari,
                  tap Share → <strong>Add to Home Screen</strong>.
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AboutCard() {
  return (
    <Card id="about">
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Info className="size-5" />
          </span>
          <div>
            <CardTitle>About Attendance Log</CardTitle>
            <CardDescription>
              A local-first time & overtime tracker with an immutable audit ledger.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-muted/40 p-3">
            <div className="text-muted-foreground">Version</div>
            <div className="mt-0.5 font-semibold">
              v{typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0"}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-3">
            <div className="text-muted-foreground">License</div>
            <div className="mt-0.5 font-semibold">MIT License</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="https://attendancelog.ibhagyesh.com/" target="_blank" rel="noreferrer">
              <ExternalLink className="size-3.5" />
              Live demo
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a
              href="https://github.com/IBHAGYESH/attendance-log"
              target="_blank"
              rel="noreferrer"
            >
              <Code2 className="size-3.5" />
              Source code
            </a>
          </Button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your data never leaves this device. Export a JSON backup from Data &amp; backup to move
          your ledger to another device.
        </p>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  usePageTitle("Settings");

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Fine-tune notifications, back up or restore your ledger, pick a theme, and install the app."
      />
      <div className="mx-auto grid max-w-4xl gap-4 sm:gap-6">
        <NotificationSettings />
        <BackupSettings />
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-1">
          <AppearanceCard />
          <PwaCard />
          <AboutCard />
        </div>
      </div>
    </div>
  );
}
