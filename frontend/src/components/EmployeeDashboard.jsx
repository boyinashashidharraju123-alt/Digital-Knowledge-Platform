import { Link } from "react-router-dom";
import {
  Activity,
  Briefcase,
  FileCheck2,
  Layers,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";

const EMPLOYEE_MODULES = [
  {
    title: "Content Publishing Queue",
    description:
      "Review, approve, and structure incoming digital books, journals, and research assets.",
    metric: "14 Pending Reviews",
    icon: FileCheck2,
  },
  {
    title: "Access & Entitlement Governance",
    description:
      "Manage role-based access policies, customer subscriptions, and institutional tiers.",
    metric: "99.8% Policy Compliance",
    icon: ShieldCheck,
  },
  {
    title: "Platform Usage Telemetry",
    description:
      "Monitor live reading sessions, engagement trends, and service health across the platform.",
    metric: "1,420 Active Sessions",
    icon: Activity,
  },
  {
    title: "Customer Directory",
    description:
      "Inspect customer account status, active entitlements, and support requests.",
    metric: "340 Active Customers",
    icon: Users,
  },
];

export function EmployeeDashboard({ user, onLogout }) {
  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <Link to="/" style={styles.brand}>
            <div style={styles.brandMark}>
              <Layers size={18} />
            </div>
            <span style={styles.brandName}>Digital Knowledge Platform</span>
          </Link>

          <div style={styles.headerRight}>
            <span style={styles.rolePill}>
              Employee ID: {user?.id || user?.username}
            </span>
            <button type="button" onClick={onLogout} style={styles.logoutBtn}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        <section style={styles.heroBanner}>
          <div style={styles.eyebrow}>
            <Briefcase size={14} />
            <span>Employee Operations Workspace</span>
          </div>
          <h1 style={styles.title}>Welcome, Employee #{user?.id || user?.username}</h1>
          <p style={styles.subtitle}>
            Manage digital knowledge operations, govern access policies, and monitor
            platform-wide telemetry from your unified workspace.
          </p>
          {user?.offlinePreview && (
            <div style={styles.previewNotice}>
              Frontend UI Preview Mode — backend authentication service is currently offline.
            </div>
          )}
        </section>

        <section style={styles.grid}>
          {EMPLOYEE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <article key={mod.title} style={styles.card}>
                <div style={styles.cardTop}>
                  <div style={styles.iconBox}>
                    <Icon size={20} />
                  </div>
                  <span style={styles.metricBadge}>{mod.metric}</span>
                </div>
                <h2 style={styles.cardTitle}>{mod.title}</h2>
                <p style={styles.cardDesc}>{mod.description}</p>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#F4F1EA",
    color: "#141414",
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  header: {
    position: "sticky",
    top: 0,
    zIndex: 20,
    backgroundColor: "rgba(244, 241, 234, 0.9)",
    backdropFilter: "blur(12px)",
    borderBottom: "1px solid rgba(20, 20, 20, 0.1)",
  },
  headerInner: {
    maxWidth: "1160px",
    margin: "0 auto",
    padding: "0 24px",
    height: "72px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    textDecoration: "none",
    color: "#141414",
    fontWeight: 700,
    fontSize: "1rem",
  },
  brandMark: {
    width: "34px",
    height: "34px",
    borderRadius: "9px",
    backgroundColor: "#141414",
    color: "#F4F1EA",
    display: "grid",
    placeItems: "center",
  },
  brandName: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    letterSpacing: "-0.02em",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  rolePill: {
    padding: "6px 12px",
    borderRadius: "999px",
    backgroundColor: "#E8E1D5",
    color: "#141414",
    fontSize: "0.82rem",
    fontWeight: 600,
  },
  logoutBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 16px",
    borderRadius: "999px",
    border: "none",
    backgroundColor: "#62745C",
    color: "#FBFAF6",
    fontSize: "0.86rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  main: {
    maxWidth: "1160px",
    margin: "0 auto",
    padding: "40px 24px 72px",
  },
  heroBanner: {
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20, 20, 20, 0.08)",
    borderRadius: "20px",
    padding: "32px",
    marginBottom: "28px",
  },
  eyebrow: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "5px 12px",
    borderRadius: "999px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    fontSize: "0.78rem",
    fontWeight: 600,
    marginBottom: "14px",
  },
  title: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "clamp(1.75rem, 3vw, 2.3rem)",
    fontWeight: 700,
    margin: "0 0 10px",
    letterSpacing: "-0.025em",
  },
  subtitle: {
    margin: 0,
    color: "#4A4945",
    fontSize: "1rem",
    lineHeight: 1.6,
    maxWidth: "660px",
  },
  previewNotice: {
    marginTop: "14px",
    display: "inline-block",
    padding: "6px 12px",
    borderRadius: "8px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    fontSize: "0.82rem",
    fontWeight: 600,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "20px",
  },
  card: {
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20, 20, 20, 0.08)",
    borderRadius: "18px",
    padding: "26px",
  },
  cardTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "18px",
  },
  iconBox: {
    width: "44px",
    height: "44px",
    borderRadius: "12px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    display: "grid",
    placeItems: "center",
  },
  metricBadge: {
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "#62745C",
    backgroundColor: "#E8E1D5",
    padding: "4px 10px",
    borderRadius: "999px",
  },
  cardTitle: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.18rem",
    fontWeight: 700,
    margin: "0 0 8px",
  },
  cardDesc: {
    margin: 0,
    fontSize: "0.94rem",
    lineHeight: 1.6,
    color: "#57554F",
  },
};
