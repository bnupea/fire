import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import ImportPage from "@/pages/ImportPage";
import TicketsPage from "@/pages/TicketsPage";
import ProcessTicketPage from "@/pages/ProcessTicketPage";
import ManagersPage from "@/pages/ManagersPage";
import BusinessUnitsPage from "@/pages/BusinessUnitsPage";
import UrgencyMapPage from "@/pages/UrgencyMapPage";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/process" element={<ProcessTicketPage />} />
            <Route path="/managers" element={<ManagersPage />} />
            <Route path="/business-units" element={<BusinessUnitsPage />} />
            <Route path="/map" element={<UrgencyMapPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
