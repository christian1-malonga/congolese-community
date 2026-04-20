import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Chatbot } from "@/components/chatbot/Chatbot";
import { HomePage } from "@/pages/HomePage";
import { CommitteePage } from "@/pages/CommitteePage";
import { GalleryPage } from "@/pages/GalleryPage";
import HighlightDetailPage from "@/pages/HighlightDetailPage";
import { AssistanceOrientationServicesPage } from "@/pages/ServicesPage";
import { RDCTimelinePage } from "@/pages/RDCTimelinePage";
import { FacultiesPage } from "@/pages/FacultiesPage";
import FacultyDepartmentsPage from "@/pages/FacultyDepartmentsPage"; // New Import
import DepartmentDetailPage from "@/pages/DepartmentDetailPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import CensusPage from "@/pages/CensusPage";
import { HousingPage } from "@/pages/HousingPage"; // Import HousingPage
import NotFound from "./pages/NotFound";
import BusinessDetailPage from "./pages/BusinessDetailPage"; // Import BusinessDetailPage
import OpportunitiesPage from "./pages/OpportunitiesPage"; // Import OpportunitiesPage
import MarketplacePage from "./pages/MarketplacePage"; // Import MarketplacePage
import FAQPage from "./pages/FAQPage";
 // Import FAQPage



const queryClient = new QueryClient();

const App = () => (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Chatbot />
                <Routes>
                    <Route path="/" element={<Layout />}>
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