import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

function formatDurationSeconds(seconds) {
  if (!seconds || seconds <= 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function formatTimestamp(ts) {
  if (!ts) return "—";
  const parsed = new Date(ts);
  if (Number.isNaN(parsed.getTime())) return ts;
  return parsed.toLocaleString();
}

function defaultExpiryDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function StudentPortal({ user, activeTab, onTabChange, onStatsUpdate, notify }) {
  const [content, setContent] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [accessFilter, setAccessFilter] = useState("All");

  // Modals
  const [detailsItem, setDetailsItem] = useState(null);
  const [detailsStats, setDetailsStats] = useState(null);
  const [studyItem, setStudyItem] = useState(null);
  const [studySeconds, setStudySeconds] = useState(0);
  const [accessDeniedState, setAccessDeniedState] = useState(null);
  const [checkingAccessId, setCheckingAccessId] = useState(null);

  // Subscribe form state
  const [subCategory, setSubCategory] = useState("JOURNAL");
  const [subExpiry, setSubExpiry] = useState(defaultExpiryDate());
  const [subLoading, setSubLoading] = useState(false);

  const fetchPortalSnapshot = useCallback(async () => {
    const [contentList, subList, historyList] = await Promise.all([
      api.getAllContent(),
      api.getSubscriptions(),
      api.getMyHistory(),
    ]);
    return {
      items: Array.isArray(contentList) ? contentList : [],
      subs: Array.isArray(subList) ? subList : [],
      hist: Array.isArray(historyList) ? historyList : [],
    };
  }, []);

  const applySnapshot = useCallback(
    ({ items, subs, hist }) => {
      setContent(items);
      setSubscriptions(subs);
      setHistory(hist);
      onStatsUpdate?.({
        contentCount: items.length,
        subscriptionCount: subs.length,
        historyCount: hist.length,
      });
    },
    [onStatsUpdate]
  );

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snapshot = await fetchPortalSnapshot();
      applySnapshot(snapshot);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchPortalSnapshot, applySnapshot]);

  useEffect(() => {
    let active = true;
    fetchPortalSnapshot()
      .then((snapshot) => {
        if (active) applySnapshot(snapshot);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPortalSnapshot, applySnapshot]);

  // Active study timer while reading modal is open
  useEffect(() => {
    if (!studyItem) return undefined;
    const interval = setInterval(() => {
      setStudySeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [studyItem]);

  const categories = useMemo(() => {
    const unique = new Set(content.map((item) => item.category).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [content]);

  const contentMap = useMemo(() => {
    const map = new Map();
    content.forEach((item) => map.set(item.id, item));
    return map;
  }, [content]);

  const isSubscribedToItem = useCallback(
    (item) => {
      if (!item) return false;
      const idStr = String(item.id);
      const cat = (item.category || "").toUpperCase();
      return subscriptions.some(
        (sub) =>
          sub.active &&
          (sub.resourceIdentifier === idStr ||
            (sub.resourceIdentifier || "").toUpperCase() === cat)
      );
    },
    [subscriptions]
  );

  const filteredContent = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return content.filter((item) => {
      const matchesSearch =
        !term ||
        (item.title || "").toLowerCase().includes(term) ||
        (item.description || "").toLowerCase().includes(term) ||
        (item.author || "").toLowerCase().includes(term) ||
        (item.publisher || "").toLowerCase().includes(term);

      const matchesCategory =
        selectedCategory === "All" ||
        (item.category || "").toUpperCase() === selectedCategory.toUpperCase();

      const matchesAccess =
        accessFilter === "All" ||
        (accessFilter === "Free" &&
          !item.subscriptionRequired &&
          item.accessLevel !== "ADMIN") ||
        (accessFilter === "Subscription" && item.subscriptionRequired) ||
        (accessFilter === "Admin" && item.accessLevel === "ADMIN");

      return matchesSearch && matchesCategory && matchesAccess;
    });
  }, [content, searchTerm, selectedCategory, accessFilter]);

  const handleOpenDetails = async (item) => {
    setDetailsItem(item);
    setDetailsStats(null);
    try {
      const stats = await api.getContentStats(item.id);
      setDetailsStats(stats);
    } catch {
      // Optional telemetry
    }
  };

  const handleStudyNow = async (item) => {
    setCheckingAccessId(item.id);
    try {
      const res = await api.checkAccess(item.id);
      const grantedContent = res?.content || item;
      setDetailsItem(null);
      setAccessDeniedState(null);
      setStudySeconds(0);
      setStudyItem(grantedContent);

      // Log READ_START session event
      try {
        await api.recordUsage({
          username: user.username,
          contentId: item.id,
          action: "READ_START",
        });
      } catch {
        // Non-blocking
      }
      const updatedHistory = await api.getMyHistory();
      setHistory(Array.isArray(updatedHistory) ? updatedHistory : []);
      onStatsUpdate?.({
        contentCount: content.length,
        subscriptionCount: subscriptions.length,
        historyCount: Array.isArray(updatedHistory) ? updatedHistory.length : history.length,
      });
    } catch (err) {
      if (err.status === 403) {
        setDetailsItem(null);
        setAccessDeniedState({
          item,
          message: err.data?.hint || err.message,
          requiredLevel: err.data?.requiredLevel || item.accessLevel,
        });
      } else {
        notify(err.message, "error");
      }
    } finally {
      setCheckingAccessId(null);
    }
  };

  const handleCompleteStudy = async () => {
    if (!studyItem) return;
    const elapsed = Math.max(studySeconds, 1);
    try {
      await api.recordUsage({
        username: user.username,
        contentId: studyItem.id,
        action: "READ_END",
        durationSeconds: elapsed,
      });
      notify(`Completed "${studyItem.title}" (${formatDurationSeconds(elapsed)} logged).`, "success");
      const updatedHistory = await api.getMyHistory();
      setHistory(Array.isArray(updatedHistory) ? updatedHistory : []);
      onStatsUpdate?.({
        contentCount: content.length,
        subscriptionCount: subscriptions.length,
        historyCount: Array.isArray(updatedHistory) ? updatedHistory.length : history.length,
      });
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setStudyItem(null);
    }
  };

  const handleQuickSubscribe = async (resourceIdentifier, resourceType) => {
    setSubLoading(true);
    try {
      await api.subscribe({
        resourceIdentifier: String(resourceIdentifier),
        resourceType,
        expiryDate: subExpiry || defaultExpiryDate(),
      });
      notify(`Subscribed to ${resourceType === "CATEGORY" ? `${resourceIdentifier} category` : "resource"}!`, "success");
      const unlockedItem = accessDeniedState?.item;
      setAccessDeniedState(null);
      await loadPortalData();
      if (unlockedItem) {
        handleStudyNow(unlockedItem);
      }
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSubLoading(false);
    }
  };

  const handleCategorySubscribeForm = async (e) => {
    e.preventDefault();
    if (!subCategory.trim()) {
      notify("Please select or enter a category.", "error");
      return;
    }
    setSubLoading(true);
    try {
      await api.subscribe({
        resourceIdentifier: subCategory.trim().toUpperCase(),
        resourceType: "CATEGORY",
        expiryDate: subExpiry,
      });
      notify(`Subscribed to ${subCategory.trim().toUpperCase()} category!`, "success");
      await loadPortalData();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSubLoading(false);
    }
  };

  const handleCancelSubscription = async (subId) => {
    try {
      await api.cancelSubscription(subId);
      notify("Subscription cancelled.", "info");
      await loadPortalData();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-panel">
          <div className="spinner spinner-lg" />
          <p>Loading knowledge catalog, subscriptions, and reading history...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Student Learning Portal</h1>
          <p>Explore peer-reviewed books, journals, and research resources with real-time access control.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={loadPortalData}>
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="alert alert-error banner-row" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={loadPortalData}>
            Retry
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="kpi-grid" aria-label="Student summary metrics">
        <button type="button" className="kpi-card" onClick={() => onTabChange("catalog")}>
          <span className="kpi-label">Available Resources</span>
          <strong className="kpi-value">{content.length}</strong>
          <span className="kpi-meta">{categories.length - 1} categories</span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onTabChange("subscriptions")}>
          <span className="kpi-label">Active Subscriptions</span>
          <strong className="kpi-value">{subscriptions.length}</strong>
          <span className="kpi-meta">Manage entitlements</span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onTabChange("history")}>
          <span className="kpi-label">Reading Events</span>
          <strong className="kpi-value">{history.length}</strong>
          <span className="kpi-meta">Logged telemetry</span>
        </button>
        <div className="kpi-card static">
          <span className="kpi-label">Account Role</span>
          <strong className="kpi-value">{user.role}</strong>
          <span className="kpi-meta">Signed in as {user.username}</span>
        </div>
      </section>

      {/* TAB: CATALOG */}
      {activeTab === "catalog" && (
        <section className="panel">
          <div className="toolbar">
            <input
              id="catalog-search"
              name="catalogSearch"
              type="search"
              className="search-input"
              placeholder="Search by title, author, publisher, or topic..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              id="catalog-category"
              name="catalogCategory"
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All Categories" : cat}
                </option>
              ))}
            </select>
            <select
              id="catalog-access"
              name="catalogAccess"
              aria-label="Filter by access tier"
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value)}
            >
              <option value="All">All Access Tiers</option>
              <option value="Free">Open Student Access</option>
              <option value="Subscription">Subscription Required</option>
              <option value="Admin">Admin Restricted</option>
            </select>
          </div>

          {filteredContent.length === 0 ? (
            <div className="empty-state">
              <h3>No matching resources</h3>
              <p>Try clearing your search filter or switching category.</p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("All");
                  setAccessFilter("All");
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="catalog-grid">
              {filteredContent.map((item) => {
                const subscribed = isSubscribedToItem(item);
                const isAdminOnly = item.accessLevel === "ADMIN";
                return (
                  <article className="resource-card" key={item.id}>
                    <div className="card-badges">
                      <span className="badge badge-category">{item.category}</span>
                      <span className="badge badge-level">{item.level || "Beginner"}</span>
                      {isAdminOnly ? (
                        <span className="badge badge-danger">Admin Only</span>
                      ) : item.subscriptionRequired ? (
                        subscribed ? (
                          <span className="badge badge-success">Subscribed</span>
                        ) : (
                          <span className="badge badge-warning">Subscription</span>
                        )
                      ) : (
                        <span className="badge badge-success">Open Access</span>
                      )}
                    </div>

                    <h3 className="card-title">{item.title}</h3>
                    <div className="card-meta">
                      <span>By {item.author || "Faculty"}</span>
                      {item.publisher && <span>• {item.publisher}</span>}
                      {item.publicationYear && <span>({item.publicationYear})</span>}
                    </div>

                    <p className="card-desc">{item.description}</p>

                    <div className="card-objectives">
                      <strong>Learning Objectives</strong>
                      <p>{item.objectives || "Explore foundational and applied concepts."}</p>
                      <span className="duration-tag">Duration: {item.duration || "2 Hours"}</span>
                    </div>

                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleOpenDetails(item)}
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={checkingAccessId === item.id}
                        onClick={() => handleStudyNow(item)}
                      >
                        {checkingAccessId === item.id ? "Checking..." : "Study Now"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: SUBSCRIPTIONS */}
      {activeTab === "subscriptions" && (
        <div className="split-panels">
          <section className="panel">
            <h2>Active Subscriptions</h2>
            <p className="panel-subtitle">
              Subscriptions unlock gated research documents and premium categories enforced by Access Service.
            </p>
            {subscriptions.length === 0 ? (
              <div className="empty-state compact">
                <h3>No active subscriptions</h3>
                <p>Subscribe to a category on the right or click Study Now on a gated resource.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Resource</th>
                      <th>Type</th>
                      <th>Expires</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptions.map((sub) => (
                      <tr key={sub.id}>
                        <td>
                          <strong>
                            {sub.resourceType === "CONTENT_ID"
                              ? contentMap.get(Number(sub.resourceIdentifier))?.title ||
                                `Content #${sub.resourceIdentifier}`
                              : sub.resourceIdentifier}
                          </strong>
                        </td>
                        <td>
                          <span className="badge badge-category">{sub.resourceType}</span>
                        </td>
                        <td>{sub.expiryDate || "Never"}</td>
                        <td>
                          <span className="badge badge-success">Active</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleCancelSubscription(sub.id)}
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>New Category Subscription</h2>
            <p className="panel-subtitle">Unlock every student-tier resource in a category.</p>
            <form onSubmit={handleCategorySubscribeForm} className="stack-form">
              <div className="form-field">
                <label htmlFor="sub-category">Category</label>
                <select
                  id="sub-category"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                >
                  {Array.from(
                    new Set([
                      "BOOK",
                      "JOURNAL",
                      "RESEARCH",
                      ...categories.filter((c) => c !== "All").map((c) => c.toUpperCase()),
                    ])
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="sub-expiry">Expiry Date</label>
                <input
                  id="sub-expiry"
                  type="date"
                  value={subExpiry}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setSubExpiry(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={subLoading}>
                {subLoading ? "Subscribing..." : "Activate Subscription"}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB: READING HISTORY */}
      {activeTab === "history" && (
        <section className="panel">
          <div className="panel-header-row">
            <div>
              <h2>My Reading & Access History</h2>
              <p className="panel-subtitle">
                Live usage events captured by Usage Service across your learning sessions.
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="empty-state compact">
              <h3>No reading history yet</h3>
              <p>Open any resource via Study Now to record access and reading duration.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Action</th>
                    <th>Resource</th>
                    <th>Duration</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((rec) => {
                    const matched = rec.contentId ? contentMap.get(rec.contentId) : null;
                    return (
                      <tr key={rec.id}>
                        <td>#{rec.id}</td>
                        <td>
                          <span className={`badge badge-action-${(rec.action || "").toLowerCase()}`}>
                            {rec.action}
                          </span>
                        </td>
                        <td>
                          {matched
                            ? matched.title
                            : rec.contentId
                              ? `Content #${rec.contentId}`
                              : "Subscription Event"}
                        </td>
                        <td>{formatDurationSeconds(rec.durationSeconds)}</td>
                        <td>{formatTimestamp(rec.timestamp)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* DETAILS MODAL */}
      {detailsItem && (
        <div className="modal-backdrop" onClick={() => setDetailsItem(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <button
              type="button"
              className="modal-close"
              onClick={() => setDetailsItem(null)}
              aria-label="Close modal"
            >
              ×
            </button>
            <div className="card-badges">
              <span className="badge badge-category">{detailsItem.category}</span>
              <span className="badge badge-level">{detailsItem.level || "Beginner"}</span>
              {detailsItem.subscriptionRequired && (
                <span className="badge badge-warning">Subscription Required</span>
              )}
            </div>

            <h2>{detailsItem.title}</h2>
            <p className="modal-meta">
              By <strong>{detailsItem.author || "Faculty"}</strong>
              {detailsItem.publisher ? ` • ${detailsItem.publisher}` : ""}
              {detailsItem.publicationYear ? ` (${detailsItem.publicationYear})` : ""}
            </p>
            <p className="modal-desc">{detailsItem.description}</p>

            <div className="modal-box">
              <h4>Learning Objectives</h4>
              <p>{detailsItem.objectives || "Master key concepts in this topic."}</p>
            </div>

            <div className="modal-stats-row">
              <div>
                <span>Estimated Duration</span>
                <strong>{detailsItem.duration || "2 Hours"}</strong>
              </div>
              <div>
                <span>Access Level</span>
                <strong>{detailsItem.accessLevel || "STUDENT"}</strong>
              </div>
              <div>
                <span>Total Accesses</span>
                <strong>{detailsStats ? detailsStats.totalAccesses : "—"}</strong>
              </div>
              <div>
                <span>Unique Readers</span>
                <strong>{detailsStats ? detailsStats.uniqueUsers : "—"}</strong>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setDetailsItem(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={checkingAccessId === detailsItem.id}
                onClick={() => handleStudyNow(detailsItem)}
              >
                {checkingAccessId === detailsItem.id ? "Checking Access..." : "Start Learning"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACCESS DENIED / SUBSCRIBE GATE MODAL */}
      {accessDeniedState && (
        <div className="modal-backdrop" onClick={() => setAccessDeniedState(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <button
              type="button"
              className="modal-close"
              onClick={() => setAccessDeniedState(null)}
              aria-label="Close modal"
            >
              ×
            </button>
            <span className="badge badge-danger">Access Restricted (403)</span>
            <h2>{accessDeniedState.item.title}</h2>
            <p className="modal-desc">{accessDeniedState.message}</p>

            {accessDeniedState.requiredLevel === "ADMIN" ? (
              <div className="alert alert-error">
                This resource requires an Administrator role (`accessLevel: ADMIN`). Contact an administrator for access.
              </div>
            ) : (
              <div className="modal-box">
                <h4>Unlock Instant Access</h4>
                <p>
                  Subscribe to this specific resource or unlock all student-tier{" "}
                  <strong>{accessDeniedState.item.category}</strong> resources.
                </p>
                <div className="modal-actions left">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={subLoading}
                    onClick={() => handleQuickSubscribe(accessDeniedState.item.id, "CONTENT_ID")}
                  >
                    {subLoading ? "Activating..." : "Subscribe to Resource"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={subLoading}
                    onClick={() =>
                      handleQuickSubscribe(accessDeniedState.item.category, "CATEGORY")
                    }
                  >
                    Subscribe to {accessDeniedState.item.category} Category
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE STUDY READER MODAL */}
      {studyItem && (
        <div className="modal-backdrop">
          <div className="modal-card modal-wide" role="dialog" aria-modal="true">
            <div className="study-header">
              <div>
                <span className="badge badge-success">Access Granted</span>
                <h2>{studyItem.title}</h2>
                <p className="modal-meta">
                  {studyItem.author} • {studyItem.category} • {studyItem.level || "Beginner"}
                </p>
              </div>
              <div className="timer-pill">
                <span>Session Timer</span>
                <strong>{formatDurationSeconds(studySeconds)}</strong>
              </div>
            </div>

            <div className="study-body">
              <h4>Learning Objectives</h4>
              <p>{studyItem.objectives}</p>
              <hr />
              <h4>Study Material</h4>
              <div className="study-reader-content">
                {(studyItem.contentBody || studyItem.description || "Content loaded.")
                  .split("\n")
                  .map((line, i) => (line.trim() ? <p key={i}>{line}</p> : <br key={i} />))}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStudyItem(null)}
              >
                Pause & Close
              </button>
              <button type="button" className="btn btn-primary" onClick={handleCompleteStudy}>
                Complete Study Session ({formatDurationSeconds(Math.max(studySeconds, 1))})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
