import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastContainer } from './components/shared/ToastContainer';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Pages
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreSkillsPage } from './pages/ExploreSkillsPage';
import { PeerProfilePage } from './pages/PeerProfilePage';
import { SessionsPage } from './pages/SessionsPage';
import { HostSessionPage } from './pages/HostSessionPage';
import { MessagesPage } from './pages/MessagesPage';
import { CreditsPage } from './pages/CreditsPage';
import { MyProfilePage } from './pages/MyProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Scroll Motion Architecture
import { SmoothScroll } from './components/scroll/SmoothScroll';
import { ScrollProgress } from './components/scroll/ScrollProgress';
import { ScrollToTop } from './components/scroll/ScrollToTop';
import { FloatingScrollButton } from './components/scroll/FloatingScrollButton';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <SmoothScroll>
          {/* Reset scroll on route changes */}
          <ScrollToTop />

          <Routes>
            {/* Public Landing & Marketing */}
            <Route path="/" element={<><ScrollProgress /><HomePage /></>} />

            {/* Public Authentication */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route element={<ProtectedRoute allowGuest />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>

            {/* Protected Student Platform (Auth Middleware Required) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/explore" element={<ExploreSkillsPage />} />
              <Route path="/peer/:id" element={<PeerProfilePage />} />
              <Route path="/sessions" element={<SessionsPage />} />
              <Route path="/host" element={<HostSessionPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/credits" element={<CreditsPage />} />
              <Route path="/profile" element={<MyProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* 404 Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>

          {/* Floating dynamic back-to-top scroll button with progress ring */}
          <FloatingScrollButton />

          {/* Global Toast Feedback System */}
          <ToastContainer />
        </SmoothScroll>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
