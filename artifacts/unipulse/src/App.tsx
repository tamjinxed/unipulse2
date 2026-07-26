import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { useAuth } from '@workspace/replit-auth-web';

// Pages
import LandingPage from '@/pages/Landing';
import Dashboard from '@/pages/Dashboard';
import AssessmentWizard from '@/pages/Assessment';
import AssessmentHistory from '@/pages/AssessmentHistory';
import StudentsList from '@/pages/Students';
import StudentDetail from '@/pages/StudentDetail';
import Appointments from '@/pages/Appointments';
import Messages from '@/pages/Messages';
import Notifications from '@/pages/Notifications';
import Profile from '@/pages/Profile';
import AdminArea from '@/pages/Admin';
import NotFound from '@/pages/not-found';
import { AppShell } from '@/components/layout/AppShell';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, allowedRoles }: { component: React.ComponentType, allowedRoles?: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  
  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center bg-background"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>;
  }
  
  if (!isAuthenticated) {
    window.location.href = '/';
    return null;
  }

  // In a real app we'd check allowedRoles against user role here.
  // But we need the full profile to get the role, which happens inside the layout.
  // The layout will handle role-based UI.
  
  return (
    <AppShell>
      <Component />
    </AppShell>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center bg-background"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>;
  }

  return (
    <Switch>
      <Route path="/">
        {isAuthenticated ? <ProtectedRoute component={Dashboard} /> : <LandingPage />}
      </Route>
      
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>
      
      <Route path="/assessment">
        <ProtectedRoute component={AssessmentWizard} />
      </Route>
      
      <Route path="/assessment/history">
        <ProtectedRoute component={AssessmentHistory} />
      </Route>

      <Route path="/students">
        <ProtectedRoute component={StudentsList} />
      </Route>

      <Route path="/students/:id">
        <ProtectedRoute component={StudentDetail} />
      </Route>

      <Route path="/appointments">
        <ProtectedRoute component={Appointments} />
      </Route>

      <Route path="/messages">
        <ProtectedRoute component={Messages} />
      </Route>

      <Route path="/notifications">
        <ProtectedRoute component={Notifications} />
      </Route>

      <Route path="/profile">
        <ProtectedRoute component={Profile} />
      </Route>

      <Route path="/admin">
        <ProtectedRoute component={AdminArea} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
