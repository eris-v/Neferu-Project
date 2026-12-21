import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Layout from "./components/Layout";
import HomeFeedPage from "./pages/HomeFeedPage";
import PostDetailPage from "./pages/PostDetailPage";
import CommunityPage from "./pages/CommunityPage";
import { AuthPage } from "./pages/AuthPage";
import { CreatePostPage } from "./pages/CreatePostPage";
import SearchPage from "./pages/SearchPage";
import UserProfilePage from "./pages/UserProfilePage";
import ChatPage from "./pages/ChatPage";

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-papyrus text-ink flex flex-col items-center justify-center gap-3">
        <img
          src="/neferu-mark.png"
          alt="Neferu"
          className="h-14 w-auto object-contain animate-pulse"
        />
        <span className="font-display text-xs uppercase tracking-[0.26em] text-gold-deep">
          Loading Neferu...
        </span>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />

        <Route
          path="/"
          element={
            <Layout>
              <HomeFeedPage />
            </Layout>
          }
        />
        <Route
          path="/search"
          element={
            <Layout>
              <SearchPage />
            </Layout>
          }
        />
        <Route
          path="/r/:communityName"
          element={
            <Layout>
              <CommunityPage />
            </Layout>
          }
        />
        <Route
          path="/post/:postId"
          element={
            <Layout>
              <PostDetailPage />
            </Layout>
          }
        />
        <Route
          path="/submit"
          element={
            <Layout>
              <CreatePostPage />
            </Layout>
          }
        />
        <Route
          path="/u/:username"
          element={
            <Layout>
              <UserProfilePage />
            </Layout>
          }
        />
        <Route
          path="/chat"
          element={
            <Layout>
              <ChatPage />
            </Layout>
          }
        />
        <Route
          path="*"
          element={
            <Layout>
              <div className="neferu-card rounded-xl p-8 text-center space-y-3">
                <img
                  src="/neferu-mark.png"
                  alt="Neferu"
                  className="h-12 w-auto mx-auto opacity-85"
                />
                <h1 className="font-display text-xl font-bold text-ink">
                  Page Not Found
                </h1>
                <p className="text-sm text-muted">
                  The page you are looking for does not exist.
                </p>
                <Link
                  to="/"
                  className="inline-block px-5 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium transition"
                >
                  Back to Home
                </Link>
              </div>
            </Layout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}
