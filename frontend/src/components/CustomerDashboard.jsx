import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Clock,
  Compass,
  Layers,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const CUSTOMER_CATALOG = [
  {
    id: 1,
    title: "Distributed Systems Architecture",
    category: "Engineering",
    readTime: "18 min read",
    access: "Included",
  },
  {
    id: 2,
    title: "Applied Cryptography & Zero-Trust",
    category: "Security",
    readTime: "24 min read",
    access: "Included",
  },
  {
    id: 3,
    title: "Foundations of Machine Intelligence",
    category: "AI & Data",
    readTime: "30 min read",
    access: "Subscribed",
  },
  {
    id: 4,
    title: "Modern Data Governance Playbook",
    category: "Architecture",
    readTime: "14 min read",
    access: "Included",
  },
];

export function CustomerDashboard({ user, onLogout }) {
  const [query, setQuery] = useState("");

  const filtered = CUSTOMER_CATALOG.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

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
              Customer ID: {user?.id || user?.username}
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
          <div>
            <div style={styles.eyebrow}>
              <Sparkles size={14} />
              <span>Customer Knowledge Portal</span>
            </div>
            <h1 style={styles.title}>Welcome back, Customer #{user?.id || user?.username}</h1>
            <p style={styles.subtitle}>
              Discover curated digital books, research papers, and active subscriptions
              tailored to your learning workspace.
            </p>
            {user?.offlinePreview && (
              <div style={styles.previewNotice}>
                Frontend UI Preview Mode — backend authentication service is currently offline.
              </div>
            )}
          </div>
        </section>

        <section style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statIcon}>
              <BookOpen size={18} />
            </div>
            <div>
              <div style={styles.statValue}>128</div>
              <div style={styles.statLabel}>Available Resources</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statIcon}>
              <ShieldCheck size={18} />
            </div>
            <div>
              <div style={styles.statValue}>4 Active</div>
              <div style={styles.statLabel}>Content Subscriptions</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statIcon}>
              <Clock size={18} />
            </div>
            <div>
              <div style={styles.statValue}>12.5 hrs</div>
              <div style={styles.statLabel}>Reading This Month</div>
            </div>
          </div>
        </section>

        <section style={styles.catalogSection}>
          <div style={styles.catalogHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Your Knowledge Library</h2>
              <p style={styles.sectionDesc}>
                Browse and access your entitled digital publications.
              </p>
            </div>
            <div style={styles.searchWrap}>
              <Search size={16} color="#62745C" />
              <input
                type="text"
                placeholder="Search titles or topics..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={styles.searchInput}
              />
            </div>
          </div>

          <div style={styles.cardGrid}>
            {filtered.map((item) => (
              <article key={item.id} style={styles.card}>
                <div style={styles.cardTop}>
                  <span style={styles.categoryBadge}>{item.category}</span>
                  <span style={styles.accessTag}>{item.access}</span>
                </div>
                <h3 style={styles.cardTitle}>{item.title}</h3>
                <div style={styles.cardFooter}>
                  <span style={styles.readTime}>{item.readTime}</span>
                  <span style={styles.readLink}>
                    <Compass size={14} />
                    Read Resource
                  </span>
                </div>
              </article>
            ))}
          </div>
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
    maxWidth: "640px",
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
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
    marginBottom: "36px",
  },
  statCard: {
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20, 20, 20, 0.08)",
    borderRadius: "16px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },
  statIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "11px",
    backgroundColor: "#E8E1D5",
    color: "#45563F",
    display: "grid",
    placeItems: "center",
  },
  statValue: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.3rem",
    fontWeight: 700,
  },
  statLabel: {
    fontSize: "0.84rem",
    color: "#57554F",
  },
  catalogSection: {
    marginTop: "8px",
  },
  catalogHeader: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "16px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },
  sectionTitle: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.4rem",
    fontWeight: 700,
    margin: "0 0 4px",
  },
  sectionDesc: {
    margin: 0,
    color: "#57554F",
    fontSize: "0.92rem",
  },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20, 20, 20, 0.14)",
    borderRadius: "999px",
    padding: "8px 14px",
    minWidth: "250px",
  },
  searchInput: {
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "0.9rem",
    color: "#141414",
    width: "100%",
  },
  cardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "18px",
  },
  card: {
    backgroundColor: "#FBFAF6",
    border: "1px solid rgba(20, 20, 20, 0.08)",
    borderRadius: "16px",
    padding: "22px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "16px",
  },
  cardTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryBadge: {
    fontSize: "0.75rem",
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: "999px",
    backgroundColor: "#E8E1D5",
    color: "#141414",
  },
  accessTag: {
    fontSize: "0.75rem",
    fontWeight: 600,
    color: "#62745C",
  },
  cardTitle: {
    fontFamily: '"Inter Tight", "Inter", sans-serif',
    fontSize: "1.12rem",
    fontWeight: 700,
    margin: 0,
    lineHeight: 1.3,
  },
  cardFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: "12px",
    borderTop: "1px solid rgba(20, 20, 20, 0.07)",
  },
  readTime: {
    fontSize: "0.8rem",
    color: "#57554F",
  },
  readLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "0.84rem",
    fontWeight: 600,
    color: "#62745C",
  },
};
