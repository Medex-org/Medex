import { Suspense, lazy, type ComponentType } from 'react';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { Spinner } from '@/components/ui/spinner';
import { AuthProvider } from '@/admin/auth/AuthProvider';
import { RequireAuth } from '@/admin/auth/RequireAuth';
import { RequireUserAuth } from '@/admin/auth/RequireUserAuth';
import { useSiteContent } from '@/hooks/use-site-content';

const Home = lazy(() => import('@/pages/home'));
const About = lazy(() => import('@/pages/about'));
const Team = lazy(() => import('@/pages/team'));
const DeptResearch = lazy(() => import('@/pages/departments/research'));
const DeptEducation = lazy(() => import('@/pages/departments/education'));
const ResearchCompass = lazy(() => import('@/pages/education/research-compass'));
const WhatIsClinicalResearch = lazy(() => import('@/pages/education/what-is-clinical-research'));
const MedicalExchangeGuide = lazy(() => import('@/pages/education/medical-exchange-guide'));
const GlobalHealthResearch = lazy(() => import('@/pages/education/global-health-research'));
const DeptMedicalExchange = lazy(() => import('@/pages/departments/medical-exchange'));
const DeptTechnology = lazy(() => import('@/pages/departments/technology'));
const DeptPartnerships = lazy(() => import('@/pages/departments/partnerships'));
const MedxMinds = lazy(() => import('@/pages/departments/medx-minds'));
const DynamicDepartmentPage = lazy(() => import('@/pages/departments/dynamic'));
const Events = lazy(() => import('@/pages/events'));
const Updates = lazy(() => import('@/pages/updates'));
const CityReps = lazy(() => import('@/pages/city-reps'));
const Join = lazy(() => import('@/pages/join'));
const AdminDashboard = lazy(() => import('@/admin/AdminDashboard'));
const AdminLogin = lazy(() => import('@/admin/auth/Login'));
const AuthPage = lazy(() => import('@/pages/auth-page'));
const UserDashboard = lazy(() => import('@/pages/user-dashboard'));
const EventDetail = lazy(() => import('@/pages/event-detail'));
const MembershipApply = lazy(() => import('@/pages/membership-apply'));
const MemberCard = lazy(() => import('@/pages/member-card'));
const NotFound = lazy(() => import('@/pages/not-found'));

const queryClient = new QueryClient();

function RouteFallback() {
  return (
    <div className="flex-1 flex items-center justify-center py-32">
      <Spinner className="size-6 text-accent" />
    </div>
  );
}

function ActiveDepartment({ slug, Component }: { slug: string; Component: ComponentType }) {
  const { departments } = useSiteContent();
  const active = departments.some((department) => department.slug === slug && department.isActive);
  return active ? <Component /> : <NotFound />;
}

function Router() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/about" component={About} />
        <Route path="/team" component={Team} />
        <Route path="/research"><ActiveDepartment slug="research" Component={DeptResearch} /></Route>
        <Route path="/education"><ActiveDepartment slug="education" Component={DeptEducation} /></Route>
        <Route path="/education/research-compass" component={ResearchCompass} />
        <Route path="/education/what-is-clinical-research" component={WhatIsClinicalResearch} />
        <Route path="/education/medical-exchange-guide" component={MedicalExchangeGuide} />
        <Route path="/education/global-health-research" component={GlobalHealthResearch} />
        <Route path="/medical-exchange"><ActiveDepartment slug="medical-exchange" Component={DeptMedicalExchange} /></Route>
        <Route path="/technology"><ActiveDepartment slug="technology" Component={DeptTechnology} /></Route>
        <Route path="/partnerships"><ActiveDepartment slug="partnerships" Component={DeptPartnerships} /></Route>
        <Route path="/medx-minds"><ActiveDepartment slug="medx-minds" Component={MedxMinds} /></Route>
        <Route path="/events" component={Events} />
        <Route path="/events/:slug" component={EventDetail} />
        <Route path="/updates" component={Updates} />
        <Route path="/city-reps" component={CityReps} />
        <Route path="/join" component={Join} />
        <Route path="/membership" component={MembershipApply} />
        <Route path="/member/:code" component={MemberCard} />
        <Route path="/login">{() => <AuthPage mode="login" />}</Route>
        <Route path="/signup">{() => <AuthPage mode="signup" />}</Route>
        <Route path="/dashboard">
          <RequireUserAuth>
            <UserDashboard />
          </RequireUserAuth>
        </Route>
        <Route path="/admin/login" component={AdminLogin} />
        <Route path="/admin">
          <RequireAuth>
            <AdminDashboard />
          </RequireAuth>
        </Route>
        <Route path="/:slug" component={DynamicDepartmentPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
