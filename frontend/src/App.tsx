import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Chatbot } from "@/components/chatbot/Chatbot";

// Public pages
import { HomePage } from "@/pages/HomePage";
import { CommitteePage } from "@/pages/CommitteePage";
import { GalleryPage } from "@/pages/GalleryPage";
import HighlightDetailPage from "@/pages/HighlightDetailPage";
import { AssistanceOrientationServicesPage } from "@/pages/ServicesPage";
import { RDCTimelinePage } from "@/pages/RDCTimelinePage";
import { FacultiesPage } from "@/pages/FacultiesPage";
import { DepartmentRedirect, FacultyDepartmentsRedirect, FacultyDetailPage } from "@/pages/FacultyDetailPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import { EventsPage } from "@/pages/EventsPage";
import { NewsPage } from "@/pages/NewsPage";
import ContentDetailPage from "@/pages/ContentDetailPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { AlumniPage } from "@/pages/AlumniPage";
import { PartnersPage } from "@/pages/PartnersPage";
import CensusPage from "@/pages/CensusPage";
import NotFound from "./pages/NotFound";
import BusinessDetailPage from "./pages/BusinessDetailPage";
import OpportunitiesPage from "./pages/OpportunitiesPage";
import MarketplacePage from "./pages/MarketplacePage";
import FAQPage from "./pages/FAQPage";
import PrivacyPage from "./pages/PrivacyPage";
import LoginPage from "./pages/LoginPage";
import UserPortalPage from "./pages/UserPortalPage";
import PresidentDashboardPage from "./pages/PresidentDashboardPage";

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
                <Chatbot />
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
            <Route path="census" element={<CensusPage />} />
            <Route path="opportunities" element={<OpportunitiesPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="confidentialite" element={<PrivacyPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="marketplace/:id" element={<BusinessDetailPage />} />
            <Route path="login" element={<LoginPage />} />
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
