import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuditProvider } from './context/AuditContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuditPage } from './pages/AuditPage';
import { ResultsPage } from './pages/ResultsPage';
import { PublicReportPage } from './pages/PublicReportPage';
import { ModelsPage } from './pages/ModelsPage';
import { FaqPage } from './pages/FaqPage';
import { PrivacyPage } from './pages/PrivacyPage';

export function App() {
  return (
    <AuditProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/report/:id" element={<PublicReportPage />} />
            <Route path="/models" element={<ModelsPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuditProvider>
  );
}

export default App;
