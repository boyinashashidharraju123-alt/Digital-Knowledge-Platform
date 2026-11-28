import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Compass,
  KeyRound,
  Layers,
  Lock,
  Menu,
  Network,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const FEATURES = [
  {
    id: "content",
    number: "01",
    title: "Digital Content Management",
    description:
      "Organize books, academic journals, research papers, and structured study materials with rich metadata and instant discovery.",
    icon: BookOpen,
  },
  {
    id: "access",
    number: "02",
    title: "Secure Access Management",
    description:
      "Enforce role-based permissions, content entitlements, and category subscriptions seamlessly across the platform.",
    icon: ShieldCheck,
  },
  {
    id: "auth",
    number: "03",
    title: "User Authentication",
    description:
      "Stateless token-based authentication, encrypted credentials, and role-aware session governance for every user.",
    icon: Lock,
  },
  {
    id: "usage",
    number: "04",
    title: "Usage Tracking",
    description:
      "Monitor live study sessions, reading history timelines, and per-resource engagement analytics in real time.",
    icon: Activity,
  },
  {
    id: "architecture",
    number: "05",
    title: "Service-Oriented Architecture",
    description:
      "Independent, modular services coordinated through a unified gateway for high availability, clarity, and scale.",
    icon: Network,
  },
];

const SERVICES = [
  {
    name: "Content Service",
    code: "SVC — 01",
    summary:
      "Manages digital learning assets, catalog metadata, search indexing, category filtering, and structured study materials.",
    highlights: ["Catalog & Metadata", "Instant Search", "Structured Assets"],
    icon: BookOpen,
  },
  {
    name: "Access Service",
    code: "SVC — 02",
    summary:
      "Evaluates user permissions, manages active content and category subscriptions, and enforces entitlement rules.",
    highlights: ["Role-Based Rules", "Subscription Control", "Entitlement Checks"],
    icon: ShieldCheck,
  },
  {
    name: "Usage Service",
    code: "SVC — 03",
    summary:
      "Tracks reading starts, completions, study durations, user history timelines, and platform-wide engagement metrics.",
    highlights: ["Session Telemetry", "Reading History", "Engagement Insights"],
    icon: Activity,
  },
  {
    name: "Authentication Service",
    code: "SVC — 04",
    summary:
      "Centralizes user registration, credential verification, token issuance, and secure session validation.",
    highlights: ["Token Issuance", "Session Validation", "Identity Governance"],
    icon: KeyRound,
  },
];

export function HomePage({ user, onLogout }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const heroRef = useRef(null);

  const handleHeroMouseMove = useCallback((e) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty("--mx", x.toFixed(3));
    el.style.setProperty("--my", y.toFixed(3));
  }, []);

  const handleHeroMouseLeave = useCallback(() => {
    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty("--mx", "0");
    el.style.setProperty("--my", "0");
  }, []);

  const scrollToSection = (sectionId) => {
    setMobileNavOpen(false);
    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="dkp-root">
      <div className="dkp-paper-grain" aria-hidden="true" />

      {/* Navigation Bar */}
      <header className="dkp-header">
        <div className="dkp-container dkp-nav">
          <Link
            to="/"
            className="dkp-brand"
            onClick={() => scrollToSection("home")}
          >
            <div className="dkp-brand-mark" aria-hidden="true">
              <Layers size={18} strokeWidth={2.2} />
            </div>
            <span className="dkp-brand-name">Digital Knowledge Platform</span>
          </Link>

          <nav
            className={`dkp-nav-links ${mobileNavOpen ? "open" : ""}`}
            aria-label="Primary navigation"
          >
            <button
              type="button"
              className="dkp-nav-link"
              onClick={() => scrollToSection("home")}
            >
              Home
            </button>
            <button
              type="button"
              className="dkp-nav-link"
              onClick={() => scrollToSection("explore")}
            >
              Explore
            </button>
            <button
              type="button"
              className="dkp-nav-link"
              onClick={() => scrollToSection("about")}
            >
              About
            </button>
            <button
              type="button"
              className="dkp-nav-link"
              onClick={() => scrollToSection("services")}
            >
              Services
            </button>
            {!user && (
              <>
                <Link
                  to="/login"
                  className="dkp-mobile-login"
                  onClick={() => setMobileNavOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="dkp-mobile-register"
                  onClick={() => setMobileNavOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </nav>

          <div className="dkp-nav-actions">
            {user ? (
              <>
                <Link to="/portal" className="dkp-btn dkp-btn-primary">
                  Open Portal
                  <ArrowRight size={15} />
                </Link>
                <button
                  type="button"
                  className="dkp-btn dkp-btn-ghost"
                  onClick={onLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/register" className="dkp-btn dkp-btn-outline">
                  Register
                </Link>
                <Link to="/login" className="dkp-btn dkp-btn-primary">
                  Login
                  <ArrowRight size={15} />
                </Link>
              </>
            )}

            <button
              type="button"
              className="dkp-mobile-toggle"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Interactive 3D Hero Section */}
        <section
          ref={heroRef}
          className="dkp-hero"
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
        >
          <div className="dkp-hero-glow" aria-hidden="true" />
          <div className="dkp-container dkp-hero-grid">
            <div className="dkp-hero-copy">
              <div className="dkp-eyebrow">
                <Sparkles size={14} />
                <span>Editorial Knowledge Architecture</span>
              </div>

              <h1 className="dkp-hero-title">Knowledge Beyond Boundaries.</h1>

              <p className="dkp-hero-subtitle">
                Discover, access and manage digital knowledge through a secure and
                intelligent platform.
              </p>

              <div className="dkp-hero-cta">
                <button
                  type="button"
                  className="dkp-btn dkp-btn-primary dkp-btn-lg"
                  onClick={() => scrollToSection("explore")}
                >
                  <Compass size={17} />
                  Explore Knowledge
                </button>

                {user ? (
                  <Link to="/portal" className="dkp-btn dkp-btn-outline dkp-btn-lg">
                    Go to Portal
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <Link to="/login" className="dkp-btn dkp-btn-outline dkp-btn-lg">
                    Login
                    <ArrowRight size={16} />
                  </Link>
                )}
              </div>

              <div className="dkp-hero-meta">
                <div className="dkp-meta-item">
                  <span className="dkp-meta-value">04</span>
                  <span className="dkp-meta-label">Core Services</span>
                </div>
                <div className="dkp-meta-divider" aria-hidden="true" />
                <div className="dkp-meta-item">
                  <span className="dkp-meta-value">RBAC</span>
                  <span className="dkp-meta-label">Verified Access</span>
                </div>
                <div className="dkp-meta-divider" aria-hidden="true" />
                <div className="dkp-meta-item">
                  <span className="dkp-meta-value">Live</span>
                  <span className="dkp-meta-label">Usage Telemetry</span>
                </div>
              </div>
            </div>

            {/* 3D Floating Books & Content Cards Stage */}
            <div className="dkp-hero-stage" aria-hidden="true">
              {/* Floating 3D Book 1 — Obsidian */}
              <div className="dkp-book dkp-book-1">
                <div className="dkp-book-spine" />
                <div className="dkp-book-cover">
                  <span className="dkp-book-kicker">VOL. I</span>
                  <strong className="dkp-book-title">Distributed Systems</strong>
                  <span className="dkp-book-author">Architecture &amp; Scale</span>
                </div>
                <div className="dkp-book-pages" />
              </div>

              {/* Floating 3D Book 2 — Warm Terracotta */}
              <div className="dkp-book dkp-book-2">
                <div className="dkp-book-spine" />
                <div className="dkp-book-cover">
                  <span className="dkp-book-kicker">VOL. II</span>
                  <strong className="dkp-book-title">Applied Cryptography</strong>
                  <span className="dkp-book-author">Zero-Trust Protocols</span>
                </div>
                <div className="dkp-book-pages" />
              </div>

              {/* Floating 3D Book 3 — Ivory */}
              <div className="dkp-book dkp-book-3">
                <div className="dkp-book-spine" />
                <div className="dkp-book-cover">
                  <span className="dkp-book-kicker">VOL. III</span>
                  <strong className="dkp-book-title">Machine Intelligence</strong>
                  <span className="dkp-book-author">Foundations &amp; Theory</span>
                </div>
                <div className="dkp-book-pages" />
              </div>

              {/* Floating Content Card 1 */}
              <div className="dkp-float-card dkp-float-card-1">
                <div className="dkp-float-card-icon">
                  <BookOpen size={15} />
                </div>
                <div>
                  <div className="dkp-float-card-label">Curated Collection</div>
                  <div className="dkp-float-card-title">Research &amp; Journals</div>
                </div>
              </div>

              {/* Floating Content Card 2 */}
              <div className="dkp-float-card dkp-float-card-2">
                <div className="dkp-float-card-dot" />
                <div>
                  <div className="dkp-float-card-label">Access Governance</div>
                  <div className="dkp-float-card-title">Role-Verified Session</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="explore" className="dkp-section">
          <div className="dkp-container">
            <div className="dkp-section-head">
              <span className="dkp-section-tag">Platform Capabilities</span>
              <h2 className="dkp-section-title">
                Designed for structured, intelligent knowledge delivery.
              </h2>
              <p className="dkp-section-desc">
                Every layer of the Digital Knowledge Platform is built to make
                discovering, governing, and measuring knowledge effortless.
              </p>
            </div>

            <div className="dkp-features-grid">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.id} className="dkp-feature-card">
                    <div className="dkp-feature-top">
                      <div className="dkp-feature-icon">
                        <Icon size={20} strokeWidth={1.9} />
                      </div>
                      <span className="dkp-feature-num">{feature.number}</span>
                    </div>
                    <h3 className="dkp-feature-title">{feature.title}</h3>
                    <p className="dkp-feature-desc">{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="dkp-section dkp-about-section">
          <div className="dkp-container">
            <div className="dkp-about-box">
              <div className="dkp-about-left">
                <span className="dkp-section-tag">About the Platform</span>
                <h2 className="dkp-section-title">
                  A unified environment for modern digital knowledge.
                </h2>
              </div>
              <div className="dkp-about-right">
                <p className="dkp-about-lead">
                  The platform provides a structured digital knowledge environment
                  that enables users to discover content, manage digital resources,
                  access knowledge securely and track platform usage through a
                  service-oriented architecture.
                </p>
                <div className="dkp-about-pillars">
                  <div className="dkp-pillar">
                    <strong>Discover</strong>
                    <span>Curated catalogs, categories, and instant search.</span>
                  </div>
                  <div className="dkp-pillar">
                    <strong>Govern</strong>
                    <span>Role-based access control and active subscriptions.</span>
                  </div>
                  <div className="dkp-pillar">
                    <strong>Measure</strong>
                    <span>Real-time reading history and usage telemetry.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="dkp-section">
          <div className="dkp-container">
            <div className="dkp-section-head">
              <span className="dkp-section-tag">Service Architecture</span>
              <h2 className="dkp-section-title">
                Four specialized services working in harmony.
              </h2>
              <p className="dkp-section-desc">
                A modular, service-oriented foundation separates content, access,
                usage telemetry, and authentication cleanly.
              </p>
            </div>

            <div className="dkp-services-grid">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <article key={service.name} className="dkp-service-card">
                    <div className="dkp-service-header">
                      <div className="dkp-service-icon">
                        <Icon size={20} strokeWidth={1.9} />
                      </div>
                      <span className="dkp-service-code">{service.code}</span>
                    </div>
                    <h3 className="dkp-service-title">{service.name}</h3>
                    <p className="dkp-service-summary">{service.summary}</p>
                    <ul className="dkp-service-tags">
                      {service.highlights.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="dkp-footer">
        <div className="dkp-container dkp-footer-inner">
          <div className="dkp-footer-brand">
            <div className="dkp-brand-mark" aria-hidden="true">
              <Layers size={16} strokeWidth={2.2} />
            </div>
            <div>
              <div className="dkp-brand-name">Digital Knowledge Platform</div>
              <div className="dkp-footer-copy">
                Knowledge Beyond Boundaries.
              </div>
            </div>
          </div>

          <div className="dkp-footer-links">
            <button type="button" onClick={() => scrollToSection("home")}>
              Home
            </button>
            <button type="button" onClick={() => scrollToSection("explore")}>
              Explore
            </button>
            <button type="button" onClick={() => scrollToSection("about")}>
              About
            </button>
            <button type="button" onClick={() => scrollToSection("services")}>
              Services
            </button>
            <Link to="/login">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
