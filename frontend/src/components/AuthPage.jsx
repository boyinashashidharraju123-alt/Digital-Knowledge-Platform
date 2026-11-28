
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
} from "lucide-react";
import { api } from "../services/api";
import { detectUserIdType, resolveBackendUsername } from "../utils/idDetection";
import { localLogin, getRegistry } from "../utils/idGeneration";

export function AuthPage({ onAuthSuccess, notify }) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const detection = useMemo(
    () => detectUserIdType(userId),
    [userId]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const cleanId = userId.trim();

    if (!cleanId) {
      setFeedback({
        type: "error",
        text: "Please enter your User ID.",
      });
      return;
    }

    if (!detection.isValid) {
      setFeedback({
        type: "error",
        text: "Invalid ID format. Enter a Customer ID (e.g. 123) or a 10-digit Employee ID starting with 24 (e.g. 2400030001).",
      });
      return;
    }

    if (!password) {
      setFeedback({
        type: "error",
        text: "Please enter your password.",
      });
      return;
    }

    setLoading(true);

    try {
      // Find locally registered user
      const registry = getRegistry();
      const localRecord = registry.find(
        (r) => r.userId === cleanId
      );

      // Demo numeric IDs map to seeded backend usernames (admin, student, researcher);
      // newly registered accounts use their generated numeric ID as backend username.
      const backendUsername = localRecord?.userId || resolveBackendUsername(cleanId);

      try {
        const data = await api.login(backendUsername, password);

        onAuthSuccess(data.token, {
          id: cleanId,
          username: backendUsername,
          email: localRecord?.email || data.email,
          fullName: localRecord?.fullName || data.fullName,
          role:
            data.role ||
            (detection.type === "EMPLOYEE" ? "ADMIN" : "STUDENT"),
          idType: detection.type,
        });

        return;
      } catch (err) {
        const msg = err?.message || "";

        const isNetwork =
          msg.toLowerCase().includes("cannot reach") ||
          msg.toLowerCase().includes("failed to fetch") ||
          msg.toLowerCase().includes("network") ||
          err?.status === 0;

        // Only use local login if backend is unavailable
        if (!isNetwork) {
          setFeedback({
            type: "error",
            text: msg || "Login failed. Check your ID and password.",
          });
          return;
        }
      }

      // Offline login using frontend local registry
      const local = localLogin(cleanId, password);

      if (!local.ok) {
        setFeedback({
          type: "error",
          text: local.error,
        });
        return;
      }

      if (notify) {
        notify(
          "Logged in using offline preview mode.",
          "info"
        );
      }

      onAuthSuccess(null, {
        ...local.user,
        offlinePreview: true,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "An unexpected error occurred.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.page}>
      <div style={S.container}>
        {/* Back to Home */}
        <div style={S.topbar}>
          <Link to="/" style={S.backLink}>
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>
        </div>

        <div style={S.card}>
          {/* Brand */}
          <div style={S.brandRow}>
            <div style={S.brandMark}>
              <Layers size={18} />
            </div>
            <span style={S.brandName}>
              Digital Knowledge Platform
            </span>
          </div>

          <h1 style={S.heading}>Sign in with your ID</h1>

          <p style={S.subheading}>
            Enter your Customer ID (e.g. 123) or 10-digit
            Employee ID (e.g. 2400030001) and your password.
          </p>

          <form
            onSubmit={handleSubmit}
            style={S.form}
            noValidate
          >
            {/* User ID */}
            <div style={S.field}>
              <label htmlFor="auth-uid" style={S.label}>
                User ID
              </label>

              <input
                id="auth-uid"
                type="text"
                inputMode="numeric"
                autoComplete="username"
                placeholder="e.g. 123 or 2400030001"
                value={userId}
                onChange={(e) => {
                  setUserId(e.target.value);
                  setFeedback(null);
                }}
                style={S.input}
              />

              {detection.type !== "EMPTY" && (
                <div
                  style={{
                    ...S.indicator,
                    ...(detection.isValid
                      ? S.indicatorOk
                      : S.indicatorBad),
                  }}
                >
                  {detection.isValid ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <AlertCircle size={13} />
                  )}

                  <span>{detection.label}</span>
                </div>
              )}
            </div>

            {/* Password */}
            <div style={S.field}>
              <label htmlFor="auth-pw" style={S.label}>
                Password
              </label>

              <div style={S.pwRow}>
                <input
                  id="auth-pw"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFeedback(null);
                  }}
                  style={{
                    ...S.input,
                    border: "none",
                    flex: 1,
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((p) => !p)
                  }
                  style={S.eyeBtn}
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            {/* Feedback */}
            {feedback && (
              <div
                style={{
                  ...S.feedback,
                  ...(feedback.type === "error"
                    ? S.fbError
                    : S.fbOk),
                }}
                role="alert"
              >
                {feedback.text}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading || !detection.isValid}
              style={{
                ...S.submitBtn,
                opacity:
                  loading || !detection.isValid
                    ? 0.6
                    : 1,
                cursor:
                  loading || !detection.isValid
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              <span>
                {loading ? "Signing in…" : "Login"}
              </span>
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Accepted ID Formats */}
          <div style={S.hintBox}>
            <div style={S.hintTitle}>
              Accepted ID Formats
            </div>

            <div style={S.hintRow}>
              <span>Customer ID</span>
              <code>100, 101, 102 …</code>
            </div>

            <div style={S.hintRow}>
              <span>Employee ID</span>
              <code>2400030001, 2400030002 …</code>
            </div>
          </div>

          {/* Register */}
          <p style={S.regHint}>
            New here?{" "}
            <Link to="/register" style={S.regLink}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const S = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#F4F1EA",
    color: "#141414",
    fontFamily:
      '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 20px",
  },

  container: {
    width: "100%",
    maxWidth: "460px",
  },

  topbar: {
    marginBottom: "18px",
  },

  backLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    textDecoration: "none",
    color: "#141414",
    fontSize: "0.9rem",
    fontWeight: 600,
    padding: "8px 14px",
    borderRadius: "999px",
    backgroundColor: "#E8E1D5",
  },

  card: {
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20,20,20,0.1)",
    borderRadius: "22px",
    padding: "34px 30px",
    boxShadow: "0 20px 50px rgba(20,20,20,0.08)",
  },

  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "22px",
  },

  brandMark: {
    width: "34px",
    height: "34px",
    borderRadius: "9px",
    backgroundColor: "#141414",
    color: "#F4F1EA",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },

  brandName: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontWeight: 700,
    fontSize: "0.98rem",
  },

  heading: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.75rem",
    fontWeight: 700,
    margin: "0 0 8px",
    letterSpacing: "-0.025em",
  },

  subheading: {
    margin: "0 0 22px",
    fontSize: "0.92rem",
    color: "#57554F",
    lineHeight: 1.55,
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
  },

  label: {
    fontSize: "0.86rem",
    fontWeight: 600,
    color: "#141414",
  },

  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(20,20,20,0.16)",
    backgroundColor: "#FFFFFF",
    color: "#141414",
    fontSize: "0.96rem",
    outline: "none",
    boxSizing: "border-box",
  },

  pwRow: {
    display: "flex",
    alignItems: "center",
    borderRadius: "12px",
    border: "1px solid rgba(20,20,20,0.16)",
    backgroundColor: "#FFFFFF",
    paddingRight: "8px",
  },

  eyeBtn: {
    background: "transparent",
    border: "none",
    color: "#57554F",
    cursor: "pointer",
    padding: "6px",
    display: "grid",
    placeItems: "center",
  },

  indicator: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "0.81rem",
    fontWeight: 600,
    padding: "5px 10px",
    borderRadius: "8px",
    alignSelf: "flex-start",
  },

  indicatorOk: {
    backgroundColor: "#E8E1D5",
    color: "#45563F",
  },

  indicatorBad: {
    backgroundColor: "#FCEAEA",
    color: "#9B2C2C",
  },

  feedback: {
    padding: "10px 14px",
    borderRadius: "10px",
    fontSize: "0.86rem",
    lineHeight: 1.45,
  },

  fbError: {
    backgroundColor: "#FCEAEA",
    color: "#9B2C2C",
    border: "1px solid rgba(155,44,44,0.2)",
  },

  fbOk: {
    backgroundColor: "#E8E1D5",
    color: "#45563F",
  },

  submitBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "13px 20px",
    borderRadius: "999px",
    border: "none",
    backgroundColor: "#62745C",
    color: "#FBFAF6",
    fontSize: "0.95rem",
    fontWeight: 600,
    marginTop: "4px",
  },

  hintBox: {
    marginTop: "22px",
    padding: "14px 16px",
    borderRadius: "12px",
    backgroundColor: "#F4F1EA",
    border: "1px solid rgba(20,20,20,0.08)",
    fontSize: "0.82rem",
    color: "#57554F",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },

  hintTitle: {
    fontWeight: 700,
    color: "#141414",
    marginBottom: "2px",
  },

  hintRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  regHint: {
    textAlign: "center",
    marginTop: "18px",
    fontSize: "0.88rem",
    color: "#57554F",
  },

  regLink: {
    color: "#45563F",
    fontWeight: 600,
    textDecoration: "none",
  },
};
