import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { HomePage } from './pages/HomePage';
import { CalendarPage } from './pages/CalendarPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { SearchPage } from './pages/SearchPage';
import { IlanStudioPage } from './pages/IlanStudioPage';
import { CoachesPage } from './pages/CoachesPage';
import { ArchivePage } from './pages/ArchivePage';
import { LiveEventPage } from './pages/LiveEventPage';
import { DynamicContentPage } from './pages/DynamicContentPage';

export const App: React.FC = () => {
  return (
    <SiteConfigProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/calendar/" element={<CalendarPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/archive/" element={<ArchivePage />} />
            <Route path="/archive/:typeSlug" element={<ArchivePage />} />
            <Route path="/archive/:typeSlug/" element={<ArchivePage />} />
            <Route path="/event/:id" element={<LiveEventPage />} />
            <Route path="/event/:id/" element={<LiveEventPage />} />
            <Route path="/events" element={<Navigate to="/calendar/" replace />} />
            <Route path="/events/" element={<Navigate to="/calendar/" replace />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/" element={<ArticlesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/search/" element={<SearchPage />} />
            <Route path="/coaches" element={<CoachesPage />} />
            <Route path="/coaches/" element={<CoachesPage />} />
            <Route path="/studio" element={<IlanStudioPage />} />
            <Route path="/studio/" element={<IlanStudioPage />} />
            {/* Every single original WordPress page, post, landing page, and /events/:slug */}
            <Route path="*" element={<DynamicContentPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </SiteConfigProvider>
  );
};

export default App;
