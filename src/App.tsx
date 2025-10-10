import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

import { AuthProvider } from "./lib/auth";
import { Layout } from "./components/Layout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Penduduk from "./pages/Penduduk";
import Surat from "./pages/Surat";
import SuratMasuk from "./pages/SuratMasuk";
import SuratForm from "./pages/SuratForm";
import SuratPreview from "./pages/SuratPreview";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/admin" element={<Auth />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/penduduk" element={<Penduduk />} />
              <Route path="/surat" element={<Surat />} />
              <Route path="/surat-masuk" element={<SuratMasuk />} />
              <Route path="/surat/form/:jenisSurat" element={<SuratForm />} />
              <Route path="/surat/preview/:id" element={<SuratPreview />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
