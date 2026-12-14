import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import AppLayout from "@/layouts/AppLayout";
import { LoadingScreen } from "@/components/common/Spinner";

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const TrackerPage = lazy(() => import("@/pages/tracker/TrackerPage"));
const CalendarPage = lazy(() => import("@/pages/calendar/CalendarPage"));
const ProjectsPage = lazy(() => import("@/pages/projects/ProjectsPage"));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"));
const NotFoundPage = lazy(() => import("@/pages/not-found/NotFoundPage"));
import { applyTheme, useThemeStore } from "@/stores/themeStore";

function ThemeApplier() {
  const mode = useThemeStore((state) => state.mode);
  useEffect(() => applyTheme(mode), [mode]);
  return null;
}

function withSuspense(node: ReactNode) {
  return (
    <Suspense fallback={<LoadingScreen />}>{node}</Suspense>
  );
}

export default function App() {
  return (
    <>
      <ThemeApplier />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={withSuspense(<DashboardPage />)} />
          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="track" element={withSuspense(<TrackerPage />)} />
          <Route path="calendar" element={withSuspense(<CalendarPage />)} />
          <Route path="log-history" element={<Navigate to="/calendar" replace />} />
          <Route path="projects" element={withSuspense(<ProjectsPage />)} />
          <Route path="settings" element={withSuspense(<SettingsPage />)} />
          <Route path="*" element={withSuspense(<NotFoundPage />)} />
        </Route>
      </Routes>
      <Toaster theme="system" position="top-center" richColors closeButton toastOptions={{ duration: 3500 }} />
    </>
  );
}
