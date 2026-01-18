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
import { AssistanceOrientationServicesPage } from "@/pages/ServicesPage";
import { RDCTimelinePage } from "@/pages/RDCTimelinePage";
import { FacultiesPage } from "@/pages/FacultiesPage";
import FacultyDepartmentsPage from "@/pages/FacultyDepartmentsPage"; // New Import
import DepartmentDetailPage from "@/pages/DepartmentDetailPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import CensusPage from "@/pages/CensusPage";
import BusinessPage from "@/pages/BusinessPage"; // Import BusinessPage
import { HousingPage } from "@/pages/HousingPage"; // Import HousingPage
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage"; // Import LoginPage
import AuthGuard from "./components/AuthGuard"; // Import AuthGuard
import AdminLayout from "./components/layout/AdminLayout"; // Import AdminLayout
import BusinessListPage from "./pages/admin/BusinessListPage"; // Import BusinessListPage
import BusinessFormPage from "./pages/admin/BusinessFormPage"; // Import BusinessFormPage
import GalleryListPage from "./pages/admin/GalleryListPage"; // Import GalleryListPage
import GalleryUploadPage from "./pages/admin/GalleryUploadPage"; // Import GalleryUploadPage
import CensusListPage from "./pages/admin/CensusListPage"; // Import CensusListPage
import CensusDataDetailPage from "./pages/admin/CensusDataDetailPage"; // Import CensusDataDetailPage
import MessageListPage from "./pages/admin/MessageListPage"; // Import MessageListPage
import MessageDetailPage from "./pages/admin/MessageDetailPage"; // Import MessageDetailPage
import GalleryImageDetailPage from "./pages/admin/GalleryImageDetailPage"; // Import GalleryImageDetailPage
import AdminDashboardPage from "./pages/admin/AdminDashboardPage"; // Import AdminDashboardPage
import BusinessDetailPage from "./pages/BusinessDetailPage"; // Import BusinessDetailPage

const queryClient = new QueryClient();

const App = () => (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
                <Chatbot />
                <Routes>
                    <Route path="/" element={<Layout />}>
                        <Route index element={<HomePage />} />
                        <Route path="committee" element={<CommitteePage />} />
                        <Route path="gallery" element={<GalleryPage />} />
                        <Route path="services" element={<AssistanceOrientationServicesPage />} />
                        <Route path="rdc-timeline" element={<RDCTimelinePage />} />
                        <Route path="faculties" element={<FacultiesPage />} />
                        <Route path="faculties/:facultyId/departments" element={<FacultyDepartmentsPage />} />
                        <Route path="departments/:departmentId" element={<DepartmentDetailPage />} />
                        <Route path="about" element={<AboutPage />} />
                        <Route path="contact" element={<ContactPage />} />
                        <Route path="census" element={<CensusPage />} />
                        <Route path="business" element={<BusinessPage />} />
                        <Route path="business/:id" element={<BusinessDetailPage />} />
                        <Route path="housing" element={<HousingPage />} />
                        <Route path="login" element={<LoginPage />} /> {/* Login Route */}
                        <Route path="*" element={<NotFound />} />
                    </Route>
                    {/* Protected Admin Routes */}
                    <Route path="/admin" element={<AuthGuard />}>
                        <Route element={<AdminLayout />}> {/* Use AdminLayout here */}
                            <Route index element={<AdminDashboardPage />} /> {/* Admin Dashboard Page */}
                            <Route path="businesses" element={<BusinessListPage />} />
                            <Route path="businesses/new" element={<BusinessFormPage />} />
                            <Route path="businesses/edit/:id" element={<BusinessFormPage />} />
                            <Route path="gallery" element={<GalleryListPage />} />
                            <Route path="gallery/upload" element={<GalleryUploadPage />} />
                            <Route path="gallery/:id/comments" element={<GalleryImageDetailPage />} /> {/* New route */}
                            <Route path="census" element={<CensusListPage />} /> {/* Census Route */}
                            <Route path="census/:id" element={<CensusDataDetailPage />} /> {/* Census Detail Route */}
                            <Route path="messages" element={<MessageListPage />} />
                            <Route path="messages/:id" element={<MessageDetailPage />} />
                            {/* More admin routes will go here */}
                        </Route>
                    </Route>
                </Routes>
            </BrowserRouter>
        </TooltipProvider>
    </QueryClientProvider>
);

export default App;