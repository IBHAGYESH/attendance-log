import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  CalendarDays,
  Download,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Settings,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Brand, Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { LegacyMigrationDialog } from "@/features/notifications/LegacyMigrationDialog";
import { useNotificationScheduler } from "@/features/notifications/useNotificationScheduler";
import { useLedger } from "@/hooks/useLedger";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { to: "/track", label: "Track time", shortLabel: "Track", icon: Timer },
  { to: "/calendar", label: "Calendar", shortLabel: "Calendar", icon: CalendarDays },
  { to: "/projects", label: "Projects", shortLabel: "Projects", icon: FolderKanban },
  { to: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
];

const MOBILE_ITEMS: NavItem[] = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  NAV_ITEMS[3],
  NAV_ITEMS[4],
];

function pageTitleFor(pathname: string): string {
  const match = NAV_ITEMS.find((item) =>
    item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)
  );
  return match?.label ?? "Attendance Log";
}

function ActiveBadge() {
  const { projection } = useLedger();
  const activeCount = [...projection.activeByProject.values()].filter((session) => {
    const project = projection.projectById.get(session.projectId);
    return project && !project.archived;
  }).length;
  if (activeCount === 0) return null;
  return (
    <NavLink
      to="/track"
      className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success transition-colors hover:bg-success/15"
    >
      <span className="size-1.5 rounded-full bg-success live-dot" />
      {activeCount} tracking
    </NavLink>
  );
}

function InstallCard() {
  const { canInstall, prompting, promptInstall } = usePwaInstall();
  if (!canInstall) return null;

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") toast.success("Attendance Log installed");
    if (outcome === "dismissed") toast("Install dismissed");
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      disabled={prompting}
      className="group flex w-full items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-left transition-colors hover:bg-primary/10 disabled:opacity-60"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Download className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold">Install Attendance Log</span>
        <span className="block text-[0.7rem] text-muted-foreground">
          {prompting ? "Opening prompt…" : "Use it offline like a native app"}
        </span>
      </span>
    </button>
  );
}

export default function AppLayout() {
  useNotificationScheduler();
  const location = useLocation();
  const pageTitle = pageTitleFor(location.pathname);

  return (
    <div className="min-h-dvh app-backdrop">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 glass lg:flex">
        <div className="flex h-16 items-center px-5">
          <NavLink to="/" aria-label="Attendance Log home">
            <Brand />
          </NavLink>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="mb-2 px-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted-foreground/80">
            Workspace
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )
                }
              >
                <Icon className="size-[18px] shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
          <div className="pt-3">
            <NavLink
              to="/track"
              className="flex items-center gap-3 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Plus className="size-[18px]" />
              Start a session
            </NavLink>
          </div>
        </nav>
        <div className="space-y-3 border-t border-border/70 p-4">
          <InstallCard />
          <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2">
            <span className="text-xs font-medium text-muted-foreground">Appearance</span>
            <ThemeToggle />
          </div>
          <div className="px-1 text-[0.68rem] leading-relaxed text-muted-foreground">
            Local-first · your data never leaves this device.
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border/60 glass safe-top">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <NavLink to="/" className="lg:hidden" aria-label="Attendance Log home">
                <Logo className="size-9 rounded-xl" />
              </NavLink>
              <div className="min-w-0">
                <div className="truncate font-display text-base font-semibold tracking-tight lg:text-lg">
                  {pageTitle}
                </div>
                <div className="hidden text-[0.7rem] text-muted-foreground sm:block">
                  {new Date().toLocaleDateString([], {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ActiveBadge />
              <div className="lg:hidden">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-10 lg:pb-12 lg:pt-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 glass lg:hidden safe-bottom">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[0.65rem] font-semibold transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                        isActive && "bg-primary/12"
                      )}
                    >
                      <Icon className="size-[19px]" />
                    </span>
                    <span className="truncate">{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <LegacyMigrationDialog />
    </div>
  );
}
