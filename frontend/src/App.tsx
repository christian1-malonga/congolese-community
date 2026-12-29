import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { Layout } from "@/components/layout/Layout";
import { Chatbot } from "@/components/chatbot/Chatbot";

// Public pages
import { HomePage } from "@/pages/HomePage";
import NotFound from "./pages/NotFound";

// Every page except the home page is loaded only when it is opened, so the
// first visit downloads much less code (faster on phones).
const CommitteePage = lazy(() => import("@/pages/CommitteePage").then((module) => ({ default: module.CommitteePage })));
const GalleryPage = lazy(() => import("@/pages/GalleryPage").then((module) => ({ default: module.GalleryPage })));
const HighlightDetailPage = lazy(() => import("@/pages/HighlightDetailPage"));
const AssistanceOrientationServicesPage = lazy(() => import("@/pages/ServicesPage").then((module) => ({ default: module.AssistanceOrientationServicesPage })));
const RDCTimelinePage = lazy(() => import("@/pages/RDCTimelinePage").then((module) => ({ default: module.RDCTimelinePage })));
const RdcPage = lazy(() => import("@/pages/RdcPage").then((module) => ({ default: module.RdcPage })));
const FacultiesPage = lazy(() => import("@/pages/FacultiesPage").then((module) => ({ default: module.FacultiesPage })));
const DepartmentRedirect = lazy(() => import("@/pages/FacultyDetailPage").then((module) => ({ default: module.DepartmentRedirect })));
const FacultyDepartmentsRedirect = lazy(() => import("@/pages/FacultyDetailPage").then((module) => ({ default: module.FacultyDepartmentsRedirect })));
const FacultyDetailPage = lazy(() => import("@/pages/FacultyDetailPage").then((module) => ({ default: module.FacultyDetailPage })));
const AboutPage = lazy(() => import("@/pages/AboutPage").then((module) => ({ default: module.AboutPage })));
const ContactPage = lazy(() => import("@/pages/ContactPage").then((module) => ({ default: module.ContactPage })));
const EventsPage = lazy(() => import("@/pages/EventsPage").then((module) => ({ default: module.EventsPage })));
const NewsPage = lazy(() => import("@/pages/NewsPage").then((module) => ({ default: module.NewsPage })));
const ContentDetailPage = lazy(() => import("@/pages/ContentDetailPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage").then((module) => ({ default: module.DocumentsPage })));
const AlumniPage = lazy(() => import("@/pages/AlumniPage").then((module) => ({ default: module.AlumniPage })));
const GuidePage = lazy(() => import("@/pages/GuidePage"));
const EmergencyPage = lazy(() => import("@/pages/EmergencyPage"));
const CalendarPage = lazy(() => import("@/pages/CalendarPage"));
const TestimonialsPage = lazy(() => import("@/pages/TestimonialsPage"));
const SupportPage = lazy(() => import("@/pages/SupportPage"));
const PartnersPage = lazy(() => import("@/pages/PartnersPage").then((module) => ({ default: module.PartnersPage })));
const CensusPage = lazy(() => import("@/pages/CensusPage"));
const BusinessDetailPage = lazy(() => import("./pages/BusinessDetailPage"));
const OpportunitiesPage = lazy(() => import("./pages/OpportunitiesPage"));
const MarketplacePage = lazy(() => import("./pages/MarketplacePage"));
const FAQPage = lazy(() => import("./pages/FAQPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const UserPortalPage = lazy(() => import("./pages/UserPortalPage"));
const PresidentDashboardPage = lazy(() => import("./pages/PresidentDashboardPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/PasswordResetPage").then((module) => ({ default: module.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("@/pages/PasswordResetPage").then((module) => ({ default: module.ResetPasswordPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <ErrorBoundary page="nika" silent><Chatbot /></ErrorBoundary>
                <Layout />
              </>
            }
          >
            <Route index element={<HomePage />} />
            <Route path="committee" element={<CommitteePage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="gallery/:id" element={<HighlightDetailPage />} />
            <Route path="services" element={<AssistanceOrientationServicesPage />} />
            <Route path="rdc-timeline" element={<RDCTimelinePage />} />
            <Route path="rdc" element={<RdcPage />} />
            <Route path="faculties" element={<FacultiesPage />} />
            <Route path="faculties/:facultyId" element={<FacultyDetailPage />} />
            <Route path="faculties/:facultyId/departments" element={<FacultyDepartmentsRedirect />} />
            <Route path="departments/:departmentId" element={<DepartmentRedirect />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/:id" element={<ContentDetailPage kind="event" />} />
            <Route path="news" element={<NewsPage />} />
            <Route path="news/:id" element={<ContentDetailPage kind="news" />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="alumni" element={<AlumniPage />} />
            <Route path="partners" element={<PartnersPage />} />
            <Route path="guide" element={<GuidePage />} />
            <Route path="urgences" element={<EmergencyPage />} />
            <Route path="calendrier" element={<CalendarPage />} />
            <Route path="temoignages" element={<TestimonialsPage />} />
            <Route path="soutenir" element={<SupportPage />} />
            <Route path="census" element={<CensusPage />} />
            <Route path="opportunities" element={<OpportunitiesPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="confidentialite" element={<PrivacyPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="marketplace/:id" element={<BusinessDetailPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="mot-de-passe-oublie" element={<ForgotPasswordPage />} />
            <Route path="reinitialiser-mot-de-passe/:uid/:token" element={<ResetPasswordPage />} />
            <Route path="portal" element={<UserPortalPage />} />
            <Route path="president" element={<PresidentDashboardPage />} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
