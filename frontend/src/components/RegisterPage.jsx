import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ClipboardCopy,
  Eye,
  EyeOff,
  Layers,
  UserRound,
} from "lucide-react";
import { api } from "../services/api.js";
import {
  generateCustomerId,
  generateEmployeeId,
  localRegister,
} from "../utils/idGeneration";

// ─── Validation helpers ────────────────────────────────────────────────────────
function validateEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}
function validatePhone(v) {
  return /^\+?[\d\s\-().]{7,15}$/.test(v.trim());
}

/** Password rules: 8+ chars, uppercase, lowercase, digit, special character. */
function validatePassword(v) {
  if (v.length < 8) return { ok: false, msg: "Password must be at least 8 characters." };
  if (!/[A-Z]/.test(v)) return { ok: false, msg: "Password must contain at least one uppercase letter." };
  if (!/[a-z]/.test(v)) return { ok: false, msg: "Password must contain at least one lowercase letter." };
  if (!/[0-9]/.test(v)) return { ok: false, msg: "Password must contain at least one number." };
  if (!/[^A-Za-z0-9]/.test(v)) return { ok: false, msg: "Password must contain at least one special character (e.g. !@#$%)." };
  return { ok: true, msg: "" };
}

/** Returns 0–4 strength score. */
function passwordStrength(v) {
  let score = 0;
  if (v.length >= 8) score++;
  if (/[A-Z]/.test(v)) score++;
  if (/[a-z]/.test(v)) score++;
  if (/[0-9]/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  return score; // 0–5
}

// ─── Success Card ──────────────────────────────────────────────────────────────
function SuccessCard({ result, name, navigate }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(result.userId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div style={S.page}>
      <div style={S.successWrap}>
        {/* Top checkmark */}
        <div style={S.successCheck}>
          <CheckCircle2 size={38} color="#45563F" />
        </div>

        <div style={S.successBadge}>Registration Successful!</div>

        <h1 style={S.successTitle}>Welcome, {name}!</h1>
        <p style={S.successSubtitle}>
          Your {result.idType === "EMPLOYEE" ? "Employee" : "Customer"} account has
          been created. Save your ID — you will need it every time you log in.
        </p>

        {/* ID Card */}
        <div style={S.idCard}>
          <div style={S.idCardLabel}>
            {result.idType === "EMPLOYEE" ? "Employee ID" : "Customer ID"}
          </div>
          <div style={S.idCardValue}>{result.userId}</div>
          <button type="button" onClick={copy} style={S.copyBtn}>
            <ClipboardCopy size={15} />
            {copied ? "Copied!" : "Copy ID"}
          </button>
        </div>

        {/* Details */}
        <div style={S.detailsGrid}>
          <div style={S.detailItem}>
            <span style={S.detailLabel}>Account Type</span>
            <span style={S.detailValue}>
              {result.idType === "EMPLOYEE" ? "Employee" : "Customer"}
            </span>
          </div>
          <div style={S.detailItem}>
            <span style={S.detailLabel}>Login With</span>
            <span style={S.detailValue}>{result.userId}</span>
          </div>
        </div>

        <div style={S.successNote}>
          <strong>Important:</strong> Please note your{" "}
          {result.idType === "EMPLOYEE" ? "Employee" : "Customer"} ID{" "}
          <strong>{result.userId}</strong>. This is the ID you will use to log in
          to the platform.
        </div>

        <button
          type="button"
          onClick={() => navigate("/login")}
          style={S.continueBtn}
        >
          Continue to Login
        </button>
      </div>
    </div>
  );
}

// ─── Main RegisterPage ─────────────────────────────────────────────────────────
export function RegisterPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState("form"); // 'form' | 'success'
  const [successResult, setSuccessResult] = useState(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [userType, setUserType] = useState(""); // 'CUSTOMER' | 'EMPLOYEE'
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!fullName.trim()) e.fullName = "Full name is required.";
    if (!email.trim()) e.email = "Email is required.";
    else if (!validateEmail(email)) e.email = "Enter a valid email address.";
    if (!phone.trim()) e.phone = "Phone number is required.";
    else if (!validatePhone(phone)) e.phone = "Enter a valid phone number.";
    if (!password) e.password = "Password is required.";
    else {
      const pwCheck = validatePassword(password);
      if (!pwCheck.ok) e.password = pwCheck.msg;
    }
    if (!confirmPassword) e.confirmPassword = "Please confirm your password.";
    else if (password !== confirmPassword)
      e.confirmPassword = "Passwords do not match.";
    if (!userType) e.userType = "Please select an account type.";
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);

    const assignedUserId =
      userType === "EMPLOYEE" ? generateEmployeeId() : generateCustomerId();

    // Try backend first (register using the generated numeric ID as username)
    let registered = false;
    try {
      await api.register({
        username: assignedUserId,
        email: email.trim(),
        password,
        role: userType === "EMPLOYEE" ? "ADMIN" : "STUDENT",
      });
      registered = true;
    } catch {
      // Backend unavailable or not implemented — fall through to local demo
    }

    if (!registered) {
      // Frontend-only local demo registration
      const result = localRegister({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        userType,
      });
      if (!result.ok) {
        setSubmitError(result.error);
        setLoading(false);
        return;
      }
      setSuccessResult(result);
      setStep("success");
      setLoading(false);
      return;
    }

    // Backend succeeded — generate the local ID as a reference
    const result = localRegister({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      userType,
    });
    setSuccessResult(result.ok ? result : { userId: "—", idType: userType });
    setStep("success");
    setLoading(false);
  };

  if (step === "success") {
    return (
      <SuccessCard
        result={successResult}
        name={fullName.trim()}
        navigate={navigate}
      />
    );
  }

  return (
    <div style={S.page}>
      <div style={S.container}>
        {/* Back link */}
        <div style={S.topbar}>
          <Link to="/login" style={S.backLink}>
            <ArrowLeft size={16} />
            <span>Back to Login</span>
          </Link>
        </div>

        <div style={S.card}>
          {/* Brand */}
          <div style={S.brandRow}>
            <div style={S.brandMark}>
              <Layers size={18} />
            </div>
            <span style={S.brandName}>Digital Knowledge Platform</span>
          </div>

          <h1 style={S.heading}>Create an account</h1>
          <p style={S.subheading}>
            Register as a Customer or Employee. Your unique ID will be generated
            automatically.
          </p>

          {/* Account Type – shown first so the form reads top-to-bottom */}
          <div style={S.typeRow}>
            <TypeCard
              active={userType === "CUSTOMER"}
              onClick={() => {
                setUserType("CUSTOMER");
                setErrors((prev) => ({ ...prev, userType: "" }));
              }}
              icon={<UserRound size={22} />}
              label="Customer"
              description="Access knowledge resources and subscriptions."
            />
            <TypeCard
              active={userType === "EMPLOYEE"}
              onClick={() => {
                setUserType("EMPLOYEE");
                setErrors((prev) => ({ ...prev, userType: "" }));
              }}
              icon={<Briefcase size={22} />}
              label="Employee"
              description="Manage content, access policies, and analytics."
            />
          </div>
          {errors.userType && <FieldError msg={errors.userType} />}

          <form onSubmit={handleSubmit} style={S.form} noValidate>
            <Field
              label="Full Name"
              id="reg-full-name"
              type="text"
              value={fullName}
              onChange={(v) => {
                setFullName(v);
                setErrors((prev) => ({ ...prev, fullName: "" }));
              }}
              placeholder="e.g. Alex Morgan"
              error={errors.fullName}
              autoComplete="name"
            />

            <Field
              label="Email Address"
              id="reg-email"
              type="email"
              value={email}
              onChange={(v) => {
                setEmail(v);
                setErrors((prev) => ({ ...prev, email: "" }));
              }}
              placeholder="e.g. alex@example.com"
              error={errors.email}
              autoComplete="email"
            />

            <Field
              label="Phone Number"
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(v) => {
                setPhone(v);
                setErrors((prev) => ({ ...prev, phone: "" }));
              }}
              placeholder="e.g. +91 9876543210"
              error={errors.phone}
              autoComplete="tel"
            />

            {/* Password */}
            <div style={S.fieldWrap}>
              <label htmlFor="reg-pw" style={S.label}>
                Password
              </label>
              <div
                style={{
                  ...S.pwWrap,
                  borderColor: errors.password
                    ? "rgba(155,44,44,0.5)"
                    : "rgba(20,20,20,0.16)",
                }}
              >
                <input
                  id="reg-pw"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: "" }));
                  }}
                  placeholder="Min 8 chars, upper, lower, number, special"
                  autoComplete="new-password"
                  style={S.pwInput}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  style={S.eyeBtn}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Strength bar */}
              {password.length > 0 && (
                <StrengthBar score={passwordStrength(password)} />
              )}
              {errors.password && <FieldError msg={errors.password} />}
            </div>

            {/* Confirm Password */}
            <div style={S.fieldWrap}>
              <label htmlFor="reg-cpw" style={S.label}>
                Confirm Password
              </label>
              <div
                style={{
                  ...S.pwWrap,
                  borderColor: errors.confirmPassword
                    ? "rgba(155,44,44,0.5)"
                    : confirmPassword && password === confirmPassword
                    ? "rgba(69,86,63,0.5)"
                    : "rgba(20,20,20,0.16)",
                }}
              >
                <input
                  id="reg-cpw"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  style={S.pwInput}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  style={S.eyeBtn}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <FieldError msg={errors.confirmPassword} />
              )}
            </div>

            {submitError && (
              <div style={S.submitError} role="alert">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ ...S.submitBtn, opacity: loading ? 0.65 : 1 }}
            >
              {loading ? "Creating Account…" : "Register"}
            </button>
          </form>

          <p style={S.loginHint}>
            Already have an account?{" "}
            <Link to="/login" style={S.loginLink}>
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Small helpers ─────────────────────────────────────────────────────────────
function Field({ label, id, type, value, onChange, placeholder, error, autoComplete }) {
  return (
    <div style={S.fieldWrap}>
      <label htmlFor={id} style={S.label}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        style={{
          ...S.input,
          borderColor: error ? "rgba(155,44,44,0.4)" : "rgba(20,20,20,0.16)",
        }}
      />
      {error && <FieldError msg={error} />}
    </div>
  );
}

function FieldError({ msg }) {
  return <span style={S.fieldError}>{msg}</span>;
}

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"];
const STRENGTH_COLORS = ["", "#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#1a7a3f"];

function StrengthBar({ score }) {
  return (
    <div style={S.strengthWrap}>
      <div style={S.strengthBars}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              ...S.strengthSegment,
              backgroundColor:
                i <= score ? STRENGTH_COLORS[score] : "rgba(20,20,20,0.1)",
            }}
          />
        ))}
      </div>
      <span style={{ ...S.strengthLabel, color: STRENGTH_COLORS[score] || "#57554F" }}>
        {STRENGTH_LABELS[score]}
      </span>
    </div>
  );
}

function TypeCard({ active, onClick, icon, label, description }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...S.typeCard,
        ...(active ? S.typeCardActive : {}),
      }}
    >
      <div
        style={{
          ...S.typeIcon,
          ...(active ? S.typeIconActive : {}),
        }}
      >
        {icon}
      </div>
      <strong style={S.typeLabel}>{label}</strong>
      <span style={S.typeDesc}>{description}</span>
    </button>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#F4F1EA",
    color: "#141414",
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    display: "flex",
    justifyContent: "center",
    padding: "36px 20px 60px",
  },
  container: {
    width: "100%",
    maxWidth: "520px",
  },
  topbar: { marginBottom: "18px" },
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
    padding: "32px 28px",
    boxShadow: "0 20px 50px rgba(20,20,20,0.08)",
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "20px",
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
    fontSize: "1.7rem",
    fontWeight: 700,
    margin: "0 0 6px",
    letterSpacing: "-0.025em",
  },
  subheading: {
    margin: "0 0 22px",
    fontSize: "0.92rem",
    color: "#57554F",
    lineHeight: 1.5,
  },
  typeRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
    marginBottom: "8px",
  },
  typeCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
    padding: "16px 12px",
    borderRadius: "14px",
    border: "1.5px solid rgba(20,20,20,0.12)",
    backgroundColor: "#F4F1EA",
    cursor: "pointer",
    textAlign: "center",
    transition: "border-color 0.2s, background-color 0.2s",
  },
  typeCardActive: {
    borderColor: "#62745C",
    backgroundColor: "#E8E1D5",
  },
  typeIcon: {
    width: "44px",
    height: "44px",
    borderRadius: "11px",
    backgroundColor: "#E8E1D5",
    color: "#57554F",
    display: "grid",
    placeItems: "center",
  },
  typeIconActive: {
    backgroundColor: "#62745C",
    color: "#FBFAF6",
  },
  typeLabel: {
    fontSize: "0.95rem",
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontWeight: 700,
    color: "#141414",
  },
  typeDesc: {
    fontSize: "0.78rem",
    color: "#57554F",
    lineHeight: 1.4,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    marginTop: "18px",
  },
  fieldWrap: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "0.86rem",
    fontWeight: 600,
    color: "#141414",
  },
  input: {
    width: "100%",
    padding: "11px 14px",
    borderRadius: "11px",
    border: "1px solid rgba(20,20,20,0.16)",
    backgroundColor: "#FFFFFF",
    color: "#141414",
    fontSize: "0.95rem",
    outline: "none",
    boxSizing: "border-box",
  },
  pwWrap: {
    display: "flex",
    alignItems: "center",
    borderRadius: "11px",
    border: "1px solid rgba(20,20,20,0.16)",
    backgroundColor: "#FFFFFF",
    paddingRight: "8px",
    // overflow hidden removed — it was clipping the focus outline of inner inputs
  },
  pwInput: {
    // Used inside pwWrap; border is owned by pwWrap, not the input itself
    flex: 1,
    padding: "11px 14px",
    border: "none",
    backgroundColor: "transparent",
    color: "#141414",
    fontSize: "0.95rem",
    outline: "none",
    minWidth: 0, // prevent flex overflow
  },
  eyeBtn: {
    background: "transparent",
    border: "none",
    color: "#57554F",
    cursor: "pointer",
    padding: "6px",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },
  fieldError: {
    fontSize: "0.8rem",
    color: "#9B2C2C",
    marginTop: "2px",
  },
  strengthWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "4px",
  },
  strengthBars: {
    display: "flex",
    gap: "4px",
    flex: 1,
  },
  strengthSegment: {
    height: "4px",
    flex: 1,
    borderRadius: "999px",
    transition: "background-color 0.25s ease",
  },
  strengthLabel: {
    fontSize: "0.75rem",
    fontWeight: 600,
    minWidth: "72px",
    textAlign: "right",
  },
  submitError: {
    padding: "10px 14px",
    borderRadius: "10px",
    backgroundColor: "#FCEAEA",
    color: "#9B2C2C",
    border: "1px solid rgba(155,44,44,0.2)",
    fontSize: "0.86rem",
  },
  submitBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "13px 20px",
    borderRadius: "999px",
    border: "none",
    backgroundColor: "#62745C",
    color: "#FBFAF6",
    fontSize: "0.95rem",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "4px",
  },
  loginHint: {
    textAlign: "center",
    marginTop: "18px",
    fontSize: "0.88rem",
    color: "#57554F",
  },
  loginLink: {
    color: "#45563F",
    fontWeight: 600,
    textDecoration: "none",
  },

  // Success card
  successWrap: {
    width: "100%",
    maxWidth: "460px",
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20,20,20,0.1)",
    borderRadius: "22px",
    padding: "36px 30px",
    boxShadow: "0 20px 50px rgba(20,20,20,0.08)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "14px",
    textAlign: "center",
  },
  successCheck: {
    width: "68px",
    height: "68px",
    borderRadius: "50%",
    backgroundColor: "#E8E1D5",
    display: "grid",
    placeItems: "center",
  },
  successBadge: {
    padding: "5px 14px",
    borderRadius: "999px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    fontSize: "0.82rem",
    fontWeight: 700,
  },
  successTitle: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.6rem",
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.025em",
  },
  successSubtitle: {
    margin: 0,
    fontSize: "0.92rem",
    color: "#57554F",
    lineHeight: 1.55,
    maxWidth: "340px",
  },
  idCard: {
    width: "100%",
    backgroundColor: "#141414",
    borderRadius: "16px",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
  },
  idCardLabel: {
    fontSize: "0.78rem",
    fontWeight: 700,
    color: "#E8E1D5",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
  idCardValue: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "2.6rem",
    fontWeight: 700,
    color: "#FBFAF6",
    letterSpacing: "0.06em",
  },
  copyBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 16px",
    borderRadius: "999px",
    border: "1px solid rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#E8E1D5",
    fontSize: "0.84rem",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "4px",
  },
  detailsGrid: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
  },
  detailItem: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    backgroundColor: "#F4F1EA",
    borderRadius: "12px",
    padding: "12px 14px",
    textAlign: "left",
  },
  detailLabel: {
    fontSize: "0.74rem",
    fontWeight: 700,
    color: "#57554F",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  detailValue: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: "#141414",
  },
  successNote: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    fontSize: "0.84rem",
    lineHeight: 1.5,
    textAlign: "left",
  },
  continueBtn: {
    padding: "13px 28px",
    borderRadius: "999px",
    border: "none",
    backgroundColor: "#62745C",
    color: "#FBFAF6",
    fontSize: "0.96rem",
    fontWeight: 600,
    cursor: "pointer",
    width: "100%",
  },
};
