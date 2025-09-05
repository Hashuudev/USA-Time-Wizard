import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import TimezoneMapper from "./pages/TimezoneMapper";
import CSVFormatter from "./pages/CSVFormatter";
import TexasNumberRemover from "./pages/TexasNumberRemover";
import CombinedCSVProcessor from "./pages/CombinedCSVProcessor";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/combined-csv-processor" element={<CombinedCSVProcessor />} />
          <Route path="/timezone-mapper" element={<TimezoneMapper />} />
          <Route path="/csv-formatter" element={<CSVFormatter />} />
          <Route path="/texas-number-remover" element={<TexasNumberRemover />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
