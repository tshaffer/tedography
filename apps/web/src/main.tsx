import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import App from './App';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginScreen } from './components/auth/LoginScreen';
import { PeopleBrowsePage } from './components/people/PeopleBrowsePage';
import { PeopleDevPage } from './components/people/PeopleDevPage';
import { PersonDetailPage } from './components/people/PersonDetailPage';
import { PeopleReviewPage } from './components/people/PeopleReviewPage';
import { AdminPage } from './components/admin/AdminPage';
import { UsersPage } from './components/admin/UsersPage';
import { RolesPage } from './components/admin/RolesPage';
import { PresentationPage } from './components/presentation/PresentationPage';
import { FrameShowEditorPage } from './components/frame/FrameShowEditorPage';
import { FrameShowsPage } from './components/frame/FrameShowsPage';
import { installDialogDragging } from './utilities/dialogDrag';

function AuthGate({ children }: { children: React.ReactNode }): React.ReactElement {
  const { user, loading } = useAuth();
  if (loading) {
    // Blank while we check for an existing session
    return <div style={{ height: '100vh', background: '#1a1a2e' }} />;
  }
  if (!user) {
    return <LoginScreen />;
  }
  return <>{children}</>;
}

installDialogDragging();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <AuthGate>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/people" element={<PeopleBrowsePage />} />
          <Route path="/people/:personId" element={<PersonDetailPage />} />
          <Route path="/people/dev" element={<PeopleDevPage />} />
          <Route path="/people/review" element={<PeopleReviewPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/roles" element={<RolesPage />} />
          <Route path="/frame-shows" element={<FrameShowsPage />} />
          <Route path="/frame-shows/:showId" element={<FrameShowEditorPage />} />
          <Route path="/present" element={<PresentationPage />} />
        </Routes>
      </BrowserRouter>
    </AuthGate>
  </AuthProvider>
);
