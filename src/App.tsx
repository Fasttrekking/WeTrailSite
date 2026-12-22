import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CalendarPage } from './pages/CalendarPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { IlanStudioPage } from './pages/IlanStudioPage';
import { DynamicContentPage } from './pages/DynamicContentPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/calendar/" element={<CalendarPage />} />
          <Route path="/events" element={<Navigate to="/calendar/" replace />} />
          <Route path="/events/" element={<Navigate to="/calendar/" replace />} />
          <Route path="/articles" element={<ArticlesPage />} />
          <Route path="/articles/" element={<ArticlesPage />} />
          <Route path="/studio" element={<IlanStudioPage />} />
          <Route path="/studio/" element={<IlanStudioPage />} />
          {/* Every single original WordPress page, post, landing page, and /events/:slug */}
          <Route path="*" element={<DynamicContentPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
};

export default App;
