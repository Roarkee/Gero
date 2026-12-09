import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import { useEffect } from "react";

import { useAuthStore } from "./store/authStore";
import { useUIStore } from "./store/uiStore";
import ProtectedRoute from "./components/shared/ProtectedRoute";
import PortalRoute from "./components/shared/PortalRoute";

// Pages
import Login from "./features/auth/Login";
import Register from "./features/auth/Register";
import AuthLayout from "./features/auth/components/AuthLayout";
import LandingPage from "./features/landing/LandingPage";
import Dashboard from "./features/dashboard/pages/Dashboard";
import ProjectsDashboard from "./features/projects/pages/ProjectsDashboard";
import ProjectWorkspace from "./features/projects/pages/ProjectWorkspace";
import DashboardLayout from "./layouts/DashboardLayout";
import ClientPortalLayout from "./layouts/ClientPortalLayout";
import ProposalsList from "./features/proposals/pages/ProposalsList";
import NewProposal from "./features/proposals/pages/NewProposal";
import ProposalWorkspace from "./features/proposals/pages/ProposalWorkspace";
import ClientsLayout from "./features/clients/ClientsLayout";
import ClientsDashboard from "./features/clients/pages/ClientsDashboard";
import ClientsList from "./features/clients/pages/ClientsList";
import PipelineBoard from "./features/clients/pages/PipelineBoard";
import ClientDetail from "./features/clients/pages/ClientDetail";
import FollowUpQueue from "./features/clients/pages/FollowUpQueue";
import InvoicesLayout from "./features/invoices/InvoicesLayout";
import InvoicesOverview from "./features/invoices/pages/InvoicesOverview";
import InvoicesList from "./features/invoices/pages/InvoicesList";
import InvoiceInsights from "./features/invoices/pages/InvoiceInsights";
import InvoiceDetails from "./features/invoices/pages/InvoiceDetails";
import ExpensesLayout, { OpenInList } from "./features/expenses/ExpensesLayout";
import ExpensesOverview from "./features/expenses/pages/ExpensesOverview";
import ExpensesList from "./features/expenses/pages/ExpensesList";
import CategoriesPage from "./features/expenses/pages/CategoriesPage";
import BudgetsPage from "./features/expenses/pages/BudgetsPage";
import BudgetDetail from "./features/expenses/pages/BudgetDetail";
import SettingsLayout from "./features/settings/SettingsLayout";
import PaymentSettings from "./features/payments/pages/PaymentSettings";
import NotificationsPage from "./features/notifications/pages/NotificationsPage";
import PortalHome from "./features/clientPortal/pages/PortalHome";
import PortalDashboard from "./features/clientPortal/pages/PortalDashboard";
import PortalInvoices from "./features/clientPortal/pages/PortalInvoices";
import PortalProject from "./features/clientPortal/pages/PortalProject";
import AcceptInvite from "./features/clientPortal/pages/AcceptInvite";
import NewRequest from "./features/clientPortal/pages/NewRequest";
import PublicInvoice from "./features/clientPortal/pages/PublicInvoice";
import PaymentStatus from "./features/payments/pages/PaymentStatus";

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// An old /dashboard/ai-workflow/:id link opens the same proposal.
function OldProposalLink() {
  const { id } = useParams();
  return <Navigate to={`/proposals/${id}`} replace />;
}

function App() {
  const { checkAuth } = useAuthStore();
  const { darkMode } = useUIStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          {/* Sign-in and sign-up share a frame so switching between them animates smoothly. */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route path="/portal/accept-invite" element={<AcceptInvite />} />
          <Route path="/invoice/:id" element={<PublicInvoice />} />
          <Route path="/payment/status" element={<PaymentStatus />} />
 
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/proposals" element={<ProposalsList />} />
            <Route path="/proposals/new" element={<NewProposal />} />
            <Route path="/proposals/:id" element={<ProposalWorkspace />} />
            {/* "AI Workflow" became Proposals; old links still land in the right place. */}
            <Route path="/dashboard/ai-history" element={<Navigate to="/proposals" replace />} />
            <Route path="/dashboard/ai-workflow" element={<Navigate to="/proposals" replace />} />
            <Route path="/dashboard/ai-workflow/new" element={<Navigate to="/proposals/new" replace />} />
            <Route path="/dashboard/ai-workflow/:id" element={<OldProposalLink />} />
            <Route path="/projects" element={<ProjectsDashboard />} />
            <Route path="/projects/:projectId" element={<ProjectWorkspace />} />
            <Route path="/clients" element={<ClientsLayout />}>
              <Route index element={<ClientsDashboard />} />
              <Route path="list" element={<ClientsList />} />
              <Route path="board" element={<PipelineBoard />} />
              <Route path="attention" element={<Navigate to="/clients/follow-ups" replace />} />
              <Route path="follow-ups" element={<FollowUpQueue />} />
              <Route path=":id" element={<ClientDetail />} />
            </Route>
            <Route path="/invoices" element={<InvoicesLayout />}>
              <Route index element={<InvoicesOverview />} />
              <Route path="list" element={<InvoicesList />} />
              <Route path="insights" element={<InvoiceInsights />} />
              {/* The old chart pages are one Insights page now. */}
              {["revenue", "collections", "client-risk", "cash-flow"].map((path) => (
                <Route key={path} path={path} element={<Navigate to="/invoices/insights" replace />} />
              ))}
              <Route path=":id" element={<InvoiceDetails />} />
            </Route>
            <Route path="/expenses" element={<ExpensesLayout />}>
              <Route index element={<ExpensesOverview />} />
              <Route path="list" element={<ExpensesList />} />
              <Route path="new" element={<Navigate to="/expenses/list?log=1" replace />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="categories/:id" element={<OpenInList param="category" />} />
              <Route path="budgets" element={<BudgetsPage />} />
              <Route path="budgets/new" element={<Navigate to="/expenses/budgets?new=1" replace />} />
              <Route path="budgets/:id" element={<BudgetDetail />} />
              <Route path=":expenseId" element={<OpenInList param="expense" />} />
              <Route path=":expenseId/edit" element={<OpenInList param="expense" />} />
            </Route>
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsLayout />}>
              <Route index element={<Navigate to="/settings/payments" replace />} />
              <Route path="payments" element={<PaymentSettings />} />
              <Route path="notifications" element={<div className="p-8 text-gray-500">Notification preferences coming soon.</div>} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

          {/* Client Portal */}
          <Route
            path="/portal"
            element={
              <PortalRoute>
                <ClientPortalLayout />
              </PortalRoute>
            }
          >
            <Route index element={<Navigate to="/portal/dashboard" replace />} />
            <Route path="dashboard" element={<PortalDashboard />} />
            <Route path="projects" element={<PortalHome />} />
            <Route path="projects/:id" element={<PortalProject />} />
            <Route path="invoices" element={<PortalInvoices />} />
            <Route path="request" element={<NewRequest />} />
          </Route>
        </Routes>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          // The app's night surfaces and Geist type.
          style: {
            background: "#14141f",
            color: "#fcfcfc",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "12px",
            boxShadow: "0 16px 40px -12px rgba(0,0,0,0.7)",
            fontFamily: '"Geist", ui-sans-serif, system-ui, sans-serif',
            fontSize: "14px",
            lineHeight: "20px",
            padding: "10px 14px",
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: "#34d399",
              secondary: "#0a0a13",
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: "#f87171",
              secondary: "#0a0a13",
            },
          },
        }}
      />

      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
