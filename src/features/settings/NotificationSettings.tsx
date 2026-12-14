import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  BellRing,
  Clock3,
  Hourglass,
  Info,
  PlayCircle,
  Send,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  notificationDefinitions,
  type NotificationDefinition,
  type NotificationParamDef,
} from "@/features/notifications/registry";
import {
  getNotificationPermission,
  notificationsSupported,
  requestNotificationPermission,
  showLocalNotification,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { useNotificationStore } from "@/stores/notificationStore";

const ICONS: Record<string, LucideIcon> = {
  "shift-starting-soon": BellRing,
  "shift-ending-soon": Hourglass,
  "overtime-started": PlayCircle,
  "overtime-hourly": Clock3,
};

function iconFor(definition: NotificationDefinition): LucideIcon {
  return ICONS[definition.id] ?? Timer;
}

function ParamInput({
  param,
  value,
  onCommit,
  disabled,
}: {
  param: NotificationParamDef;
  value: number;
  onCommit: (value: number) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(text);
    if (Number.isNaN(parsed)) {
      setText(String(value));
      return;
    }
    const clamped = Math.min(param.max, Math.max(param.min, Math.round(parsed)));
    setText(String(clamped));
    onCommit(clamped);
  };

  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={param.min}
        max={param.max}
        step={param.step ?? 1}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        className="h-8 w-20 text-center text-xs tabular-nums"
        aria-label={`${param.label} for ${param.key}`}
      />
      {param.suffix && <span className="text-xs text-muted-foreground">{param.suffix}</span>}
    </div>
  );
}

function NotificationRow({ definition }: { definition: NotificationDefinition }) {
  const masterEnabled = useNotificationStore((s) => s.masterEnabled);
  const enabledMap = useNotificationStore((s) => s.enabled);
  const paramsMap = useNotificationStore((s) => s.params);
  const setNotificationEnabled = useNotificationStore((s) => s.setNotificationEnabled);
  const setNotificationParam = useNotificationStore((s) => s.setNotificationParam);

  const enabled = enabledMap[definition.id] ?? definition.defaultEnabled;
  const Icon = iconFor(definition);

  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">{definition.title}</h3>
              {!enabled && <Badge variant="muted">Off</Badge>}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {definition.description}
            </p>
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={!masterEnabled}
          onCheckedChange={(checked) => setNotificationEnabled(definition.id, checked)}
          aria-label={`Toggle ${definition.title}`}
        />
      </div>

      {enabled && definition.params && definition.params.length > 0 && (
        <div className="mt-3 space-y-2.5 border-t border-border/70 pt-3">
          {definition.params.map((param) => (
            <div key={param.key} className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium">{param.label}</div>
                {param.description && (
                  <div className="text-[0.7rem] text-muted-foreground">{param.description}</div>
                )}
              </div>
              <ParamInput
                param={param}
                value={paramsMap[definition.id]?.[param.key] ?? param.defaultValue}
                onCommit={(value) => setNotificationParam(definition.id, param.key, value)}
                disabled={!masterEnabled}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NotificationSettings() {
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [requesting, setRequesting] = useState(false);
  const masterEnabled = useNotificationStore((s) => s.masterEnabled);
  const setMasterEnabled = useNotificationStore((s) => s.setMasterEnabled);

  useEffect(() => {
    const refresh = () => setPermission(getNotificationPermission());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const handleRequest = async () => {
    setRequesting(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === "granted") {
        toast.success("Notifications enabled", { description: "You can fine-tune them below." });
      } else if (result === "denied") {
        toast.error("Notifications blocked", {
          description: "Allow them from your browser's site settings and try again.",
        });
      }
    } finally {
      setRequesting(false);
    }
  };

  const handleTest = async () => {
    const sent = await showLocalNotification("Attendance Log test notification", {
      body: "Notifications are working. You'll be reminded about shifts and overtime.",
      tag: "attendance-log-test",
      url: "/settings",
    });
    if (sent) {
      toast.success("Test notification sent");
    } else {
      toast.error("Could not send a notification", {
        description: "Make sure browser notifications are allowed for this site.",
      });
    }
  };

  const supported = notificationsSupported();

  return (
    <Card id="notifications">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Bell className="size-5" />
            </span>
            <div>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Choose exactly which reminders you want. New notification types automatically appear
                here as toggles.
              </CardDescription>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Switch
              checked={masterEnabled}
              onCheckedChange={setMasterEnabled}
              aria-label="Master notifications toggle"
            />
            <span className="text-[0.65rem] font-medium text-muted-foreground">
              {masterEnabled ? "All on" : "All off"}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supported && (
          <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              This browser does not support local notifications. Everything else in the app will
              keep working normally.
            </span>
          </div>
        )}

        {supported && permission !== "granted" && (
          <div className="flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-xs text-warning">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <div className="font-semibold">
                  {permission === "denied"
                    ? "Notifications are blocked in your browser"
                    : "Browser notification permission is needed"}
                </div>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  {permission === "denied"
                    ? "Open your browser's site settings for this app and allow notifications, then reload."
                    : "Allow notifications so Attendance Log can remind you about upcoming shifts and overtime."}
                </p>
              </div>
            </div>
            {permission === "default" && (
              <Button size="sm" onClick={handleRequest} disabled={requesting}>
                <BellRing className="size-3.5" />
                {requesting ? "Requesting…" : "Enable notifications"}
              </Button>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          {notificationDefinitions.map((definition) => (
            <NotificationRow key={definition.id} definition={definition} />
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            <p className="leading-relaxed">
              Notifications are delivered locally on a best-effort basis while the app is open or
              running in the background as an installed PWA. Without a backend push service, a
              fully closed app cannot be woken to send reminders.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleTest}
            disabled={permission !== "granted"}
            className="shrink-0"
          >
            <Send className="size-3.5" />
            Send test
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
