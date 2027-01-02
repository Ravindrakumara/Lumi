import { Navigate, type RouteObject } from "react-router-dom";
import LearnerLayout from "../layouts/LearnerLayout";
import AdminLayout from "../layouts/AdminLayout";
import LearnerLoginPage from "../features/auth/LearnerLoginPage";
import AdminLoginPage from "../features/auth/AdminLoginPage";
import NewPasswordPage from "../features/auth/NewPasswordPage";
import HomePage from "../features/home/HomePage";
import MePage from "../features/home/MePage";
import LessonsPage from "../features/lessons/LessonsPage";
import LessonWorkbenchPage from "../features/lessons/LessonWorkbenchPage";
import ProgressPage from "../features/progress/ProgressPage";
import VocabularyPage from "../features/vocabulary/VocabularyPage";
import AchievementsPage from "../features/achievements/AchievementsPage";
import ReportsPage from "../features/reports/ReportsPage";
import SettingsPage from "../features/settings/SettingsPage";
import AdminIndexRedirect from "../features/admin/AdminIndexRedirect";
import AdminContentUploadPage from "../features/admin/AdminContentUploadPage";
import AdminUsersPage from "../features/admin/AdminUsersPage";
import AdminUserPage from "../features/admin/AdminUserPage";
import AdminLessonsPage from "../features/admin/AdminLessonsPage";
import AdminLevelTestPage from "../features/admin/AdminLevelTestPage";
import AdminMessagesPage from "../features/admin/AdminMessagesPage";
import AdminMusicPage from "../features/admin/AdminMusicPage";
import AdminPlansPage from "../features/admin/AdminPlansPage";
import AdminPronunciationPage from "../features/admin/AdminPronunciationPage";
import AdminAnalyticsPage from "../features/admin/AdminAnalyticsPage";
import AdminSecurityPage from "../features/admin/AdminSecurityPage";
import AdminAccountsPage from "../features/admin/AdminAccountsPage";
import DailyPage from "../features/daily/DailyPage";
import ReviewPage from "../features/daily/ReviewPage";
import WeeklyPage from "../features/daily/WeeklyPage";
import FinishedPage from "../features/home/FinishedPage";
import WelcomePage from "../features/onboarding/WelcomePage";
import ChoosePlanPage from "../features/subscription/ChoosePlanPage";
import AssessmentPage from "../features/assessment/AssessmentPage";
import InvoicesPage from "../features/invoices/InvoicesPage";
import ProfilePage from "../features/profile/ProfilePage";
import LanternPage from "../features/pronunciation/LanternPage";
import TwisterPage from "../features/pronunciation/TwisterPage";
import PrivacyPage from "../features/legal/PrivacyPage";
import TermsPage from "../features/legal/TermsPage";
import NotFoundPage from "../features/NotFoundPage";
import RolePlayPage from "../features/roleplay/RolePlayPage";
import RolePlayResultPage from "../features/roleplay/RolePlayResultPage";
import ProtectedRoute from "./ProtectedRoute";

export const routes: RouteObject[] = [
  { path: "/login", element: <LearnerLoginPage /> },
  { path: "/signup", element: <LearnerLoginPage /> },
  { path: "/forgot", element: <NewPasswordPage /> },
  { path: "/reset", element: <NewPasswordPage /> },
  { path: "/welcome", element: <NewPasswordPage /> },
  { path: "/privacy", element: <PrivacyPage /> },
  { path: "/terms", element: <TermsPage /> },
  { path: "/admin/login", element: <AdminLoginPage /> },

  {
    path: "/onboarding",
    element: (
      <ProtectedRoute>
        <WelcomePage />
      </ProtectedRoute>
    ),
  },

  {
    path: "/choose-plan",
    element: (
      <ProtectedRoute>
        <ChoosePlanPage />
      </ProtectedRoute>
    ),
  },

  {
    path: "/assessment",
    element: (
      <ProtectedRoute>
        <AssessmentPage />
      </ProtectedRoute>
    ),
  },

  // The old dedicated full-screen voice page is gone - the hands-free
  // conversation now runs in the floating talk box (TalkBox.tsx), so
  // there's nothing to navigate away to. Kept as a redirect so any old
  // bookmark still lands somewhere sensible.
  { path: "/voice", element: <Navigate to="/" replace /> },

  {
    path: "/",
    element: (
      <ProtectedRoute>
        <LearnerLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: "finished", element: <FinishedPage /> },
      { path: "daily", element: <DailyPage /> },
      { path: "review", element: <ReviewPage /> },
      { path: "weekly", element: <WeeklyPage /> },
      { path: "me", element: <MePage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "lessons", element: <LessonsPage /> },
      { path: "pronunciation", element: <LanternPage /> },
      { path: "twisters", element: <TwisterPage /> },
      { path: "role-play", element: <RolePlayPage /> },
      { path: "role-play/:sessionId", element: <RolePlayResultPage /> },
      { path: "lessons/:lessonId", element: <LessonWorkbenchPage /> },
      { path: "progress", element: <ProgressPage /> },
      { path: "vocabulary", element: <VocabularyPage /> },
      { path: "achievements", element: <AchievementsPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "billing", element: <InvoicesPage /> },
    ],
  },

  {
    path: "/admin",
    element: (
      <ProtectedRoute requireAdmin>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminIndexRedirect /> },
      { path: "content", element: <AdminContentUploadPage /> },
      { path: "users", element: <AdminUsersPage /> },
      { path: "users/:userId", element: <AdminUserPage /> },
      { path: "lessons", element: <AdminLessonsPage /> },
      { path: "level-test", element: <AdminLevelTestPage /> },
      { path: "pronunciation", element: <AdminPronunciationPage /> },
      { path: "plans", element: <AdminPlansPage /> },
      { path: "messages", element: <AdminMessagesPage /> },
      { path: "music", element: <AdminMusicPage /> },
      { path: "analytics", element: <AdminAnalyticsPage /> },
      { path: "security", element: <AdminSecurityPage /> },
      { path: "accounts", element: <AdminAccountsPage /> },
    ],
  },

  { path: "*", element: <NotFoundPage /> },
];
