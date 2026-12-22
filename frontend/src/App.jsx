import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import RulesPage from "./pages/RulesPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import ProfilePage from "./pages/ProfilePage";
import StudentDashboardPage from "./pages/StudentDashboardPage";
import LearningGroupsPage from "./pages/LearningGroupsPage";
import RewardsPage from "./pages/RewardsPage";
import TasksTestsPage from "./pages/TasksTestsPage";
import StudyMaterialsPage from "./pages/StudyMaterialsPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import AIAssistantPage from "./pages/AIAssistantPage";
import CareerGuidancePage from "./pages/CareerGuidancePage";
import Grade12SupportPage from "./pages/Grade12SupportPage";
import CollegeSupportPage from "./pages/CollegeSupportPage";
import GamesPage from "./pages/GamesPage";
import InterestsPage from "./pages/InterestsPage";
import VacationLearningPage from "./pages/VacationLearningPage";
import HelpCentrePage from "./pages/HelpCentrePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ModulePreviewPage from "./pages/ModulePreviewPage";

function ProtectedDashboardRoute({ children }) {
  return (
    <ProtectedRoute requireRules={true} requireOnboarding={true}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Pre-Dashboard Routes */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <LandingPage />
              </PublicLayout>
            }
          />
          <Route
            path="/rules"
            element={
              <PublicLayout>
                <RulesPage />
              </PublicLayout>
            }
          />
          <Route
            path="/login"
            element={
              <PublicLayout>
                <LoginPage />
              </PublicLayout>
            }
          />
          <Route
            path="/register"
            element={
              <PublicLayout>
                <RegisterPage />
              </PublicLayout>
            }
          />
          <Route
            path="/onboarding"
            element={
              <PublicLayout>
                <ProtectedRoute requireRules={true} requireOnboarding={false}>
                  <OnboardingPage />
                </ProtectedRoute>
              </PublicLayout>
            }
          />

          {/* Sidebar Student Dashboard Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedDashboardRoute>
                <StudentDashboardPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/groups"
            element={
              <ProtectedDashboardRoute>
                <LearningGroupsPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/rewards"
            element={
              <ProtectedDashboardRoute>
                <RewardsPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/tasks-tests"
            element={
              <ProtectedDashboardRoute>
                <TasksTestsPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/study-materials"
            element={
              <ProtectedDashboardRoute>
                <StudyMaterialsPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedDashboardRoute>
                <LeaderboardPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/ai-assistant"
            element={
              <ProtectedDashboardRoute>
                <AIAssistantPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/career-guidance"
            element={
              <ProtectedDashboardRoute>
                <CareerGuidancePage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/grade12-support"
            element={
              <ProtectedDashboardRoute>
                <Grade12SupportPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/college-support"
            element={
              <ProtectedDashboardRoute>
                <CollegeSupportPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/games"
            element={
              <ProtectedDashboardRoute>
                <GamesPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/interests"
            element={
              <ProtectedDashboardRoute>
                <InterestsPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/vacation-learning"
            element={
              <ProtectedDashboardRoute>
                <VacationLearningPage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/help-centre"
            element={
              <ProtectedDashboardRoute>
                <HelpCentrePage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireRules={false} requireOnboarding={false} requireAdmin={true}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedDashboardRoute>
                <ProfilePage />
              </ProtectedDashboardRoute>
            }
          />
          <Route
            path="/hub/:moduleId"
            element={
              <ProtectedDashboardRoute>
                <ModulePreviewPage />
              </ProtectedDashboardRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
