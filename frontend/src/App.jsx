import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AdminDashboard } from "./components/AdminDashboard";
import { AuthPage } from "./components/AuthPage";
import { CustomerDashboard } from "./components/CustomerDashboard";
import { EmployeeDashboard } from "./components/EmployeeDashboard";
import { HomePage } from "./components/HomePage";
import { RegisterPage } from "./components/RegisterPage";
import { Navbar } from "./components/Navbar";
import { StudentPortal } from "./components/StudentPortal";
import { ToastContainer } from "./components/Toast";
import {
  api,
  clearSession,
  getStoredSession,
  saveSession,
  setUnauthorizedHandler,
} from "./services/api";

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(() => Boolean(getStoredSession()?.token));
  const [activeTab, setActiveTab] = useState("catalog");
  const [navCounts, setNavCounts] = useState({});
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const handleLogout = useCallback(
    (reason, redirectPath = "/") => {
      clearSession();
      if (typeof reason === "string" && reason) {
        notify(reason, "info");
      }
      navigate(redirectPath, { replace: true });
      startTransition(() => {
        setUser(null);
        setNavCounts({});
      });
    },
    [notify, navigate]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout("Your session expired. Please sign in again.", "/login");
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Restore JWT session across page reloads if a stored token exists
  useEffect(() => {
    let active = true;
    const stored = getStoredSession();
    if (!stored?.token) {
      return undefined;
    }

    api
      .validateToken(stored.token)
      .then((validation) => {
        if (!active) return;
        if (validation?.valid) {
          const restoredUser = {
            ...stored.user,
            username: validation.username || stored.user.username,
            role: (validation.role || stored.user.role || "STUDENT").toUpperCase(),
          };
          setUser(restoredUser);
          setActiveTab(restoredUser.role === "ADMIN" ? "content" : "catalog");
        } else {
          clearSession();
        }
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setBootstrapping(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAuthSuccess = useCallback(
    (token, authenticatedUser) => {
      const normalized = {
        ...authenticatedUser,
        role: (authenticatedUser.role || "STUDENT").toUpperCase(),
      };
      if (token) {
        saveSession(token, normalized);
      }
      setUser(normalized);
      setActiveTab(normalized.role === "ADMIN" ? "content" : "catalog");
      notify(`Welcome, ${normalized.username}!`, "success");
      if (normalized.idType === "EMPLOYEE") {
        navigate("/employee-dashboard", { replace: true });
      } else if (normalized.idType === "CUSTOMER") {
        navigate("/customer-dashboard", { replace: true });
      } else {
        navigate("/portal", { replace: true });
      }
    },
    [notify, navigate]
  );

  const tabs = useMemo(() => {
    if (!user) return [];
    if (user.role === "ADMIN") {
      return [
        { id: "content", label: "Content Catalog", badge: navCounts.contentCount },
        { id: "users", label: "Users", badge: navCounts.userCount },
        { id: "reports", label: "Reports & Telemetry", badge: navCounts.eventCount },
      ];
    }
    return [
      { id: "catalog", label: "Browse Library", badge: navCounts.contentCount },
      { id: "subscriptions", label: "Subscriptions", badge: navCounts.subscriptionCount },
      { id: "history", label: "Reading History", badge: navCounts.historyCount },
    ];
  }, [user, navCounts]);

  if (bootstrapping) {
    return (
      <div className="bootstrap-screen">
        <div className="spinner spinner-lg" />
        <p>Verifying session...</p>
      </div>
    );
  }

  return (
    <div className="app-root">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              user={user}
              onLogout={() => handleLogout("Signed out successfully.", "/")}
            />
          }
        />

        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/portal" replace />
            ) : (
              <RegisterPage />
            )
          }
        />

        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/portal" replace />
            ) : (
              <AuthPage onAuthSuccess={handleAuthSuccess} notify={notify} />
            )
          }
        />

        <Route
          path="/customer-dashboard"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.idType === "EMPLOYEE" ? (
              <Navigate to="/employee-dashboard" replace />
            ) : (
              <CustomerDashboard
                user={user}
                onLogout={() => handleLogout("Signed out successfully.", "/login")}
              />
            )
          }
        />

        <Route
          path="/employee-dashboard"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.idType === "CUSTOMER" ? (
              <Navigate to="/customer-dashboard" replace />
            ) : (
              <EmployeeDashboard
                user={user}
                onLogout={() => handleLogout("Signed out successfully.", "/login")}
              />
            )
          }
        />

        <Route
          path="/portal"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <div className="workspace-shell">
                <Navbar
                  user={user}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  tabs={tabs}
                  onLogout={() => handleLogout("Signed out successfully.", "/")}
                />
                {user.role === "ADMIN" ? (
                  <AdminDashboard
                    user={user}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onStatsUpdate={setNavCounts}
                    notify={notify}
                  />
                ) : (
                  <StudentPortal
                    user={user}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onStatsUpdate={setNavCounts}
                    notify={notify}
                  />
                )}
              </div>
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
