import "./App.css";
import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import TrackerLayout from "./layouts/TrackerLayout";
import ProgrammePortalLayout from "./layouts/ProgrammePortalLayout";
import AppShell from "./components/layout/AppShell";
import TrackerRouteOverlay from "./components/layout/TrackerRouteOverlay";
import { appLabels, portalNavigation, trackerNavigation } from "./config/navigation";
import { PageLoadingState } from "./components/feedback/PageState";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

// Viewers are read only: they cannot open create or update pages.
const EDIT_ROLES = ["ADMIN", "PROGRAMME_OPERATOR"];

const LoginPage = lazy(() => import("./pages/LoginPage"));
const ShellPlaceholderPage = lazy(() => import("./pages/ShellPlaceholderPage"));
const UnifiedTrackerDashboardPage = lazy(() =>
  import("./pages/UnifiedTrackerDashboardPage"),
);
const UnifiedTrackerBeneficiariesPage = lazy(() =>
  import("./pages/UnifiedTrackerBeneficiariesPage"),
);
const UnifiedTrackerProgressPage = lazy(() =>
  import("./pages/UnifiedTrackerProgressPage"),
);
const TrackerBeneficiaryProfilePage = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryProfilePage"),
);
const TrackerBeneficiaryOverviewTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryOverviewTab"),
);
const TrackerBeneficiaryJourneyTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryJourneyTab"),
);
const TrackerBeneficiaryProgrammesTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryProgrammesTab"),
);
const TrackerBeneficiaryMilestonesTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryMilestonesTab"),
);
const TrackerBeneficiaryDocumentsTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryDocumentsTab"),
);
const TrackerBeneficiaryActivityTab = lazy(() =>
  import("./pages/tracker/TrackerBeneficiaryActivityTab"),
);
const TrackerRecommendationsPage = lazy(() =>
  import("./pages/tracker/TrackerRecommendationsPage"),
);
const TrackerRecommendationDetailPage = lazy(() =>
  import("./pages/tracker/TrackerRecommendationDetailPage"),
);
const TrackerAttentionPage = lazy(() => import("./pages/tracker/TrackerAttentionPage"));
const TrackerReportsPage = lazy(() => import("./pages/tracker/TrackerReportsPage"));
const TrackerDuplicateReviewsPage = lazy(() =>
  import("./pages/tracker/TrackerDuplicateReviewsPage"),
);
const TrackerIntegrationMonitorPage = lazy(() =>
  import("./pages/tracker/TrackerIntegrationMonitorPage"),
);
const TrackerIntegrationEventDetailPage = lazy(() =>
  import("./pages/tracker/TrackerIntegrationEventDetailPage"),
);
const TrackerReconciliationPage = lazy(() =>
  import("./pages/tracker/TrackerReconciliationPage"),
);
const PortalDashboardPage = lazy(() => import("./pages/portal/PortalDashboardPage"));
const PortalBeneficiariesPage = lazy(() =>
  import("./pages/portal/PortalBeneficiariesPage"),
);
const PortalRegisterBeneficiaryPage = lazy(() =>
  import("./pages/portal/PortalRegisterBeneficiaryPage"),
);
const PortalBeneficiaryDetailPage = lazy(() =>
  import("./pages/portal/PortalBeneficiaryDetailPage"),
);
const PortalProgrammesPage = lazy(() => import("./pages/portal/PortalProgrammesPage"));
const PortalDonorsPage = lazy(() => import("./pages/portal/PortalDonorsPage"));
const PortalProgrammeDetailPage = lazy(() =>
  import("./pages/portal/PortalProgrammeDetailPage"),
);
const PortalEnrollmentsPage = lazy(() => import("./pages/portal/PortalEnrollmentsPage"));
const PortalCreateEnrollmentPage = lazy(() =>
  import("./pages/portal/PortalCreateEnrollmentPage"),
);
const PortalEnrollmentDetailPage = lazy(() =>
  import("./pages/portal/PortalEnrollmentDetailPage"),
);
const PortalUpdateStatusPage = lazy(() => import("./pages/portal/PortalUpdateStatusPage"));
const PortalRecordMilestonePage = lazy(() =>
  import("./pages/portal/PortalRecordMilestonePage"),
);
const PortalUpdatesHistoryPage = lazy(() =>
  import("./pages/portal/PortalUpdatesHistoryPage"),
);
const ForgotPasswordPage = lazy(() => import("./pages/shared/ForgotPasswordPage"));
const NotificationsPage = lazy(() => import("./pages/shared/NotificationsPage"));
const ProfilePage = lazy(() => import("./pages/shared/ProfilePage"));
const HelpPage = lazy(() => import("./pages/shared/HelpPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminAuditLogPage = lazy(() => import("./pages/admin/AdminAuditLogPage"));
const AdminSystemsPage = lazy(() => import("./pages/admin/AdminSystemsPage"));

const trackerLegacyRedirects = {
  journeys: "/tracker/beneficiaries",
  programmes: "/tracker/progress",
};

const portalPlaceholderRoutes = [
  "reports",
];

function ForbiddenPage() {
  return (
    <main className="state-page">
      <h1>Access Denied</h1>
      <p>You do not have permission to access this workspace.</p>
    </main>
  );
}

function WorkspaceShellPage({ title, children }) {
  const { workspace, user, logout } = useAuth();

  const shellProps =
    workspace === "portal"
      ? {
          appName: appLabels.portal,
          navItems: portalNavigation,
          workspace: "portal",
        }
      : {
          appName: appLabels.tracker,
          navItems: trackerNavigation,
          workspace: "tracker",
        };

  return (
    <AppShell
      appName={shellProps.appName}
      navItems={shellProps.navItems}
      user={user}
      workspace={shellProps.workspace}
      onLogout={logout}
    >
      <section>
        <header className="page-header">
          <h2>{title}</h2>
        </header>
        {children}
      </section>
    </AppShell>
  );
}

function LandingRedirect() {
  const { isAuthenticated, workspace } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={workspace === "portal" ? "/portal/dashboard" : "/tracker/overview"}
      replace
    />
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoadingState title="Loading page" />}>
          <AppRoutes />
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

function AppRoutes() {
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation || location}>
          <Route path="/" element={<LandingRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />

          <Route
            path="/tracker"
            element={
              <ProtectedRoute allowedWorkspaces={["tracker"]}>
                <TrackerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<UnifiedTrackerDashboardPage />} />
            <Route path="beneficiaries" element={<UnifiedTrackerBeneficiariesPage />} />
            <Route
              path="beneficiaries/register"
              element={<ProtectedRoute allowedRoles={EDIT_ROLES}><PortalRegisterBeneficiaryPage /></ProtectedRoute>}
            />
            <Route
              path="beneficiaries/:beneficiaryId"
              element={<TrackerBeneficiaryProfilePage />}
            >
              <Route index element={<TrackerBeneficiaryOverviewTab />} />
              <Route path="journey" element={<TrackerBeneficiaryJourneyTab />} />
              <Route path="programmes" element={<TrackerBeneficiaryProgrammesTab />} />
              <Route path="milestones" element={<TrackerBeneficiaryMilestonesTab />} />
              <Route path="documents" element={<TrackerBeneficiaryDocumentsTab />} />
              <Route path="activity" element={<TrackerBeneficiaryActivityTab />} />
            </Route>
            <Route path="progress" element={<UnifiedTrackerProgressPage />} />
            <Route path="recommendations" element={<TrackerRecommendationsPage />} />
            <Route path="duplicates" element={<TrackerDuplicateReviewsPage />} />
            <Route
              path="recommendations/:recommendationId"
              element={<TrackerRecommendationDetailPage />}
            />
            <Route path="attention" element={<TrackerAttentionPage />} />
            <Route path="reports" element={<TrackerReportsPage />} />
            <Route path="integrations" element={<TrackerIntegrationMonitorPage />} />
            <Route
              path="integrations/:eventId"
              element={<TrackerIntegrationEventDetailPage />}
            />
            <Route path="reconciliation" element={<TrackerReconciliationPage />} />
            {Object.entries(trackerLegacyRedirects).map(([path, to]) => (
              <Route
                key={path}
                path={path}
                element={<Navigate to={to} replace />}
              />
            ))}
          </Route>

          <Route
            path="/portal"
            element={
              <ProtectedRoute allowedWorkspaces={["portal"]}>
                <ProgrammePortalLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<PortalDashboardPage />} />
            <Route path="beneficiaries" element={<PortalBeneficiariesPage />} />
            <Route path="beneficiaries/register" element={<ProtectedRoute allowedRoles={EDIT_ROLES}><PortalRegisterBeneficiaryPage /></ProtectedRoute>} />
            <Route
              path="beneficiaries/:beneficiaryId"
              element={<PortalBeneficiaryDetailPage />}
            />
            <Route path="donors" element={<PortalDonorsPage />} />
            <Route path="programmes" element={<PortalProgrammesPage />} />
            <Route path="programmes/:programCode" element={<PortalProgrammeDetailPage />} />
            <Route path="enrollments" element={<PortalEnrollmentsPage />} />
            <Route path="enrollments/new" element={<ProtectedRoute allowedRoles={EDIT_ROLES}><PortalCreateEnrollmentPage /></ProtectedRoute>} />
            <Route path="enrollments/:enrollmentId" element={<PortalEnrollmentDetailPage />} />
            <Route
              path="enrollments/:enrollmentId/update-status"
              element={<ProtectedRoute allowedRoles={EDIT_ROLES}><PortalUpdateStatusPage /></ProtectedRoute>}
            />
            <Route
              path="enrollments/:enrollmentId/milestones/new"
              element={<ProtectedRoute allowedRoles={EDIT_ROLES}><PortalRecordMilestonePage /></ProtectedRoute>}
            />
            <Route path="updates" element={<PortalUpdatesHistoryPage />} />
            {portalPlaceholderRoutes.map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <ShellPlaceholderPage
                    title={`Portal ${path.charAt(0).toUpperCase()}${path.slice(1)}`}
                    description="This route is intentionally scaffolded in Phase A and will be implemented in later UI phases."
                  />
                }
              />
            ))}
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute
                allowedWorkspaces={["tracker"]}
                allowedRoles={["ADMIN", "PROGRAMME_OPERATOR"]}
              >
                <TrackerLayout />
              </ProtectedRoute>
            }
          >
            <Route path="integrations" element={<TrackerIntegrationMonitorPage />} />
            <Route path="integrations/events" element={<TrackerIntegrationMonitorPage />} />
            <Route
              path="integrations/events/:eventId"
              element={<TrackerIntegrationEventDetailPage />}
            />
            <Route path="reconciliation" element={<TrackerReconciliationPage />} />
            <Route
              path="systems"
              element={
                <ProtectedRoute allowedRoles={["ADMIN", "PROGRAMME_OPERATOR"]}>
                  <AdminSystemsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="users"
              element={
                <ProtectedRoute allowedRoles={["ADMIN", "PROGRAMME_OPERATOR"]}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit"
              element={
                <ProtectedRoute allowedRoles={["ADMIN", "PROGRAMME_OPERATOR"]}>
                  <AdminAuditLogPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <WorkspaceShellPage title="Notifications">
                  <NotificationsPage />
                </WorkspaceShellPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <WorkspaceShellPage title="Profile">
                  <ProfilePage />
                </WorkspaceShellPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/help"
            element={
              <ProtectedRoute>
                <WorkspaceShellPage title="Help">
                  <HelpPage />
                </WorkspaceShellPage>
              </ProtectedRoute>
            }
          />

          <Route path="/programme-portal/*" element={<Navigate to="/portal/dashboard" replace />} />
          <Route path="/unified-tracker/*" element={<Navigate to="/tracker/overview" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {backgroundLocation && (
        <Routes>
          <Route
            path="/tracker/beneficiaries/:beneficiaryId/*"
            element={
              <ProtectedRoute allowedWorkspaces={["tracker"]}>
                <TrackerRouteOverlay title="Beneficiary Profile">
                  <TrackerBeneficiaryProfilePage />
                </TrackerRouteOverlay>
              </ProtectedRoute>
            }
          >
            <Route index element={<TrackerBeneficiaryOverviewTab />} />
            <Route path="journey" element={<TrackerBeneficiaryJourneyTab />} />
            <Route path="programmes" element={<TrackerBeneficiaryProgrammesTab />} />
            <Route path="milestones" element={<TrackerBeneficiaryMilestonesTab />} />
            <Route path="documents" element={<TrackerBeneficiaryDocumentsTab />} />
            <Route path="activity" element={<TrackerBeneficiaryActivityTab />} />
          </Route>
          <Route
            path="/tracker/recommendations/:recommendationId"
            element={
              <ProtectedRoute allowedWorkspaces={["tracker"]}>
                <TrackerRouteOverlay title="Recommendation Details">
                  <TrackerRecommendationDetailPage />
                </TrackerRouteOverlay>
              </ProtectedRoute>
            }
          />
          <Route
            path="/tracker/integrations/:eventId"
            element={
              <ProtectedRoute allowedWorkspaces={["tracker"]}>
                <TrackerRouteOverlay title="Integration Event Details">
                  <TrackerIntegrationEventDetailPage />
                </TrackerRouteOverlay>
              </ProtectedRoute>
            }
          />
        </Routes>
      )}
    </>
  );
}

export default App;
