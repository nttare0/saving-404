import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/components/auth/auth-provider"
import { AuthGate } from "@/components/auth/auth-gate"
import { WorkspaceProvider } from "@/store/workspace"
import { AppShell } from "@/components/layout/app-shell"
import { RouteEffects } from "@/components/layout/route-effects"
import { OverviewPage } from "@/pages/overview"
import { CirclesPage } from "@/pages/circles"
import { CircleDetailPage } from "@/pages/circle-detail"
import { LoansPage } from "@/pages/loans"
import { GroupPage } from "@/pages/group"
import { JoinGroupPage } from "@/pages/join-group"
import { BudgetPage } from "@/pages/budget"
import { VaultPage } from "@/pages/vault"
import { SettingsPage } from "@/pages/settings"
import { NotFoundPage } from "@/pages/not-found"
import { GROUP_SAVING_ENABLED } from "@/lib/features"

export function AppRoutes() {
  return (
    <>
      <RouteEffects />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          {GROUP_SAVING_ENABLED ? (
            <>
              <Route path="group" element={<GroupPage />} />
              <Route path="circles" element={<CirclesPage />} />
              <Route path="circles/:circleId" element={<CircleDetailPage />} />
              <Route path="join/:code" element={<JoinGroupPage />} />
              <Route path="loans" element={<LoansPage />} />
            </>
          ) : (
            <>
              <Route path="group" element={<Navigate to="/" replace />} />
              <Route path="circles" element={<Navigate to="/" replace />} />
              <Route path="circles/:circleId" element={<Navigate to="/" replace />} />
              <Route path="join/:code" element={<Navigate to="/" replace />} />
              <Route path="loans" element={<Navigate to="/" replace />} />
            </>
          )}
          <Route path="budget" element={<BudgetPage />} />
          <Route path="vault" element={<VaultPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AuthGate>
            <WorkspaceProvider>
              <AppRoutes />
            </WorkspaceProvider>
          </AuthGate>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
