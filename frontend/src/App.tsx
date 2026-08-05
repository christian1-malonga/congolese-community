import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
// import AdminLayout from "@/components/layout/AdminLayout";
// import AdminGuard from "@/components/layout/AdminGuard";
import { Chatbot } from "@/components/chatbot/Chatbot";

// Public pages
import { HomePage } from "@/pages/HomePage";
import { CommitteePage } from "@/pages/CommitteePage";
import { GalleryPage } from "@/pages/GalleryPage";
import HighlightDetailPage from "@/pages/HighlightDetailPage";
import { AssistanceOrientationServicesPage } from "@/pages/ServicesPage";
import { RDCTimelinePage } from "@/pages/RDCTimelinePage";
import { FacultiesPage } from "@/pages/FacultiesPage";
import FacultyDepartmentsPage from "@/pages/FacultyDepartmentsPage";
import DepartmentDetailPage from "@/pages/DepartmentDetailPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import { EventsPage } from "@/pages/EventsPage";
import { NewsPage } from "@/pages/NewsPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { AlumniPage } from "@/pages/AlumniPage";
import { PartnersPage } from "@/pages/PartnersPage";
import CensusPage from "@/pages/CensusPage";
import { HousingPage } from "@/pages/HousingPage";
import NotFound from "./pages/NotFound";
import BusinessDetailPage from "./pages/BusinessDetailPage";
import OpportunitiesPage from "./pages/OpportunitiesPage";
import MarketplacePage from "./pages/MarketplacePage";
import FAQPage from "./pages/FAQPage";

// Admin pages
// import AdminLoginPage from "@/pages/admin/AdminLoginPage";
// import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
// import AdminOpportunitiesPage from "@/pages/admin/AdminOpportunitiesPage";
// import AdminEventsPage from "@/pages/admin/AdminEventsPage";
// import AdminNewsPage from "@/pages/admin/AdminNewsPage";
// import AdminDocumentsPage from "@/pages/admin/AdminDocumentsPage";
// import AdminGalleryPage from "@/pages/admin/AdminGalleryPage";
// import AdminGalleryImagesPage from "@/pages/admin/AdminGalleryImagesPage";
// import AdminMarketplacePage from "@/pages/admin/AdminMarketplacePage";
// import AdminMarketplaceArticlesPage from "@/pages/admin/AdminMarketplaceArticlesPage";
// import AdminMessagesPage from "@/pages/admin/AdminMessagesPage";
// import AdminCensusPage from "@/pages/admin/AdminCensusPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        {/* Chatbot is only shown on public pages */}
        <Routes>
          {/* ── Admin Routes ── */}
          {/* <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="gallery" element={<AdminGalleryPage />} />
              <Route path="gallery-images" element={<AdminGalleryImagesPage />} />
              <Route path="marketplace" element={<AdminMarketplacePage />} />
              <Route path="marketplace-articles" element={<AdminMarketplaceArticlesPage />} />
              <Route path="opportunities" element={<AdminOpportunitiesPage />} />
              <Route path="events" element={<AdminEventsPage />} />
              <Route path="news" element={<AdminNewsPage />} />
              <Route path="documents" element={<AdminDocumentsPage />} />
              <Route path="messages" element={<AdminMessagesPage />} />
              <Route path="census" element={<AdminCensusPage />} />
            </Route>
          </Route> */}

          {/* ── Public Routes ── */}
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
            <Route path="faculties/:facultyId/departments" element={<FacultyDepartmentsPage />} />
            <Route path="departments/:departmentId" element={<DepartmentDetailPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="news" element={<NewsPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="alumni" element={<AlumniPage />} />
            <Route path="partners" element={<PartnersPage />} />
            <Route path="census" element={<CensusPage />} />
            <Route path="opportunities" element={<OpportunitiesPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="marketplace/:id" element={<BusinessDetailPage />} />
            <Route path="housing" element={<HousingPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
