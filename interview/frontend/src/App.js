import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { InterviewProvider, useInterview } from "./state/InterviewContext";
import { ThemeProvider } from "./theme/ThemeProvider";
import DashboardLayout from "./layout/DashboardLayout";
import HomePage from "./pages/HomePage";
import UploadPage from "./pages/UploadPage";
import QuestionsPage from "./pages/QuestionsPage";
import ResultsPage from "./pages/ResultsPage";
import AdminPage from "./pages/AdminPage";
import AuthPage from "./pages/AuthPage";

function ProtectedRoute({ children }) {
  const { user } = useInterview();
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <InterviewProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route element={<DashboardLayout />}>
              <Route index element={<HomePage />} />
              <Route path="upload" element={<ProtectedRoute><UploadPage /></ProtectedRoute>} />
              <Route path="questions" element={<QuestionsPage />} />
              <Route path="results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
              <Route path="admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </InterviewProvider>
    </ThemeProvider>
  );
}
