import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const EMPTY_FORM = {
  title: "",
  author: "",
  category: "BOOK",
  description: "",
  publisher: "",
  publicationYear: new Date().getFullYear(),
  accessLevel: "STUDENT",
  subscriptionRequired: false,
  level: "Beginner",
  duration: "2 Hours",
  objectives: "",
  contentBody: "",
};

function formatDurationSeconds(seconds) {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatTimestamp(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
}

export function AdminDashboard({ user, activeTab, onTabChange, onStatsUpdate, notify }) {
  const [content, setContent] = useState([]);
  const [users, setUsers] = useState([]);
  const [usageRecords, setUsageRecords] = useState([]);
  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Content search & form
  const [contentSearch, setContentSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statsModal, setStatsModal] = useState(null);

  // Users search & confirm delete
  const [userSearch, setUserSearch] = useState("");
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  // Reports filter
  const [actionFilter, setActionFilter] = useState("ALL");
  const [userFilter, setUserFilter] = useState("");

  const fetchAdminSnapshot = useCallback(async () => {
    const [contentList, userList, allUsage, summaryData] = await Promise.all([
      api.getAllContent(),
      api.getUsers(),
      api.getAllUsage(),
      api.getUsageSummary(),
    ]);
    return {
      items: Array.isArray(contentList) ? contentList : [],
      userRows: Array.isArray(userList) ? userList : [],
      usageRows: Array.isArray(allUsage) ? allUsage : [],
      summaryData: summaryData || null,
    };
  }, []);

  const applyAdminSnapshot = useCallback(
    ({ items, userRows, usageRows, summaryData }) => {
      setContent(items);
      setUsers(userRows);
      setUsageRecords(usageRows);
      setSummary(summaryData);

      onStatsUpdate?.({
        contentCount: items.length,
        userCount: userRows.length,
        eventCount: usageRows.length,
      });
    },
    [onStatsUpdate]
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snapshot = await fetchAdminSnapshot();
      applyAdminSnapshot(snapshot);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchAdminSnapshot, applyAdminSnapshot]);

  useEffect(() => {
    let active = true;
    fetchAdminSnapshot()
      .then((snapshot) => {
        if (active) applyAdminSnapshot(snapshot);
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
  }, [fetchAdminSnapshot, applyAdminSnapshot]);

  const contentTitleById = useMemo(() => {
    const map = new Map();
    content.forEach((c) => map.set(c.id, c.title));
    return map;
  }, [content]);

  const filteredContent = useMemo(() => {
    const term = contentSearch.trim().toLowerCase();
    if (!term) return content;
    return content.filter(
      (item) =>
        (item.title || "").toLowerCase().includes(term) ||
        (item.category || "").toLowerCase().includes(term) ||
        (item.author || "").toLowerCase().includes(term)
    );
  }, [content, contentSearch]);

  const filteredUsers = useMemo(() => {
    const term = userSearch.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (u) =>
        (u.username || "").toLowerCase().includes(term) ||
        (u.email || "").toLowerCase().includes(term) ||
        (u.role || "").toLowerCase().includes(term)
    );
  }, [users, userSearch]);

  const filteredReports = useMemo(() => {
    const uTerm = userFilter.trim().toLowerCase();
    return usageRecords.filter((rec) => {
      const matchesAction =
        actionFilter === "ALL" || (rec.action || "").toUpperCase() === actionFilter;
      const matchesUser =
        !uTerm || (rec.username || "").toLowerCase().includes(uTerm);
      return matchesAction && matchesUser;
    });
  }, [usageRecords, actionFilter, userFilter]);

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, author: user.username });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      author: item.author || "",
      category: item.category || "BOOK",
      description: item.description || "",
      publisher: item.publisher || "",
      publicationYear: item.publicationYear || new Date().getFullYear(),
      accessLevel: item.accessLevel || "STUDENT",
      subscriptionRequired: Boolean(item.subscriptionRequired),
      level: item.level || "Beginner",
      duration: item.duration || "2 Hours",
      objectives: item.objectives || "",
      contentBody: item.contentBody || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.title.trim()) {
      setFormError("Title is required.");
      return;
    }
    if (!form.category.trim()) {
      setFormError("Category is required.");
      return;
    }
    if (!form.description.trim()) {
      setFormError("Description is required.");
      return;
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      author: form.author.trim() || user.username,
      category: form.category.trim().toUpperCase(),
      description: form.description.trim(),
      publisher: form.publisher.trim() || "ScholarSphere Press",
      publicationYear: form.publicationYear ? Number(form.publicationYear) : new Date().getFullYear(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.updateContent(editingId, payload);
        notify(`Updated "${payload.title}" successfully.`, "success");
      } else {
        await api.createContent(payload);
        notify(`Created "${payload.title}" successfully.`, "success");
      }
      setShowForm(false);
      setEditingId(null);
      await loadAdminData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteContent = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteContent(deleteTarget.id);
      notify(`Deleted "${deleteTarget.title}".`, "info");
      setDeleteTarget(null);
      await loadAdminData();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleViewContentStats = async (item) => {
    try {
      const data = await api.getContentStats(item.id);
      setStatsModal({ item, stats: data });
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === "ADMIN" ? "STUDENT" : "ADMIN";
    try {
      await api.updateUserRole(targetUser.id, nextRole);
      notify(`Updated ${targetUser.username} role to ${nextRole}.`, "success");
      await loadAdminData();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await api.deleteUser(deleteUserTarget.id);
      notify(`Deleted user "${deleteUserTarget.username}".`, "info");
      setDeleteUserTarget(null);
      await loadAdminData();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-panel">
          <div className="spinner spinner-lg" />
          <p>Loading platform content, registered users, and engagement analytics...</p>
        </div>
      </main>
    );
  }

  const actionBreakdown = summary?.actionBreakdown || {};
  const maxActionCount = Math.max(1, ...Object.values(actionBreakdown));

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Admin Control Center</h1>
          <p>Manage digital learning assets, user access permissions, and platform usage telemetry.</p>
        </div>
        <div className="header-cta-group">
          <button type="button" className="btn btn-outline" onClick={loadAdminData}>
            Refresh All
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onTabChange("content");
              openAddForm();
            }}
          >
            + Add Content
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error banner-row" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={loadAdminData}>
            Retry
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="kpi-grid" aria-label="Admin overview metrics">
        <button type="button" className="kpi-card" onClick={() => onTabChange("content")}>
          <span className="kpi-label">Knowledge Resources</span>
          <strong className="kpi-value">{content.length}</strong>
          <span className="kpi-meta">Click to manage catalog</span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onTabChange("users")}>
          <span className="kpi-label">Registered Users</span>
          <strong className="kpi-value">{users.length}</strong>
          <span className="kpi-meta">
            {users.filter((u) => u.role === "ADMIN").length} admin •{" "}
            {users.filter((u) => u.role === "STUDENT").length} student
          </span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onTabChange("reports")}>
          <span className="kpi-label">Tracked Events</span>
          <strong className="kpi-value">{summary?.totalEvents ?? usageRecords.length}</strong>
          <span className="kpi-meta">View audit & reports</span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onTabChange("reports")}>
          <span className="kpi-label">Total Study Time</span>
          <strong className="kpi-value">
            {formatDurationSeconds(summary?.totalDurationSeconds || 0)}
          </strong>
          <span className="kpi-meta">{summary?.uniqueUsers || 0} active readers</span>
        </button>
      </section>

      {/* TAB: CONTENT MANAGEMENT */}
      {activeTab === "content" && (
        <section className="panel">
          <div className="panel-header-row">
            <div>
              <h2>Knowledge Content Catalog</h2>
              <p className="panel-subtitle">Create, edit, configure access gating, or remove resources.</p>
            </div>
            <div className="toolbar compact">
              <input
                id="admin-content-search"
                name="contentSearch"
                type="search"
                className="search-input"
                placeholder="Filter catalog..."
                value={contentSearch}
                onChange={(e) => setContentSearch(e.target.value)}
              />
              <button type="button" className="btn btn-primary" onClick={openAddForm}>
                + New Resource
              </button>
            </div>
          </div>

          {showForm && (
            <form className="editor-card" onSubmit={handleSaveContent}>
              <div className="editor-header">
                <h3>{editingId ? `Edit Content #${editingId}` : "Create New Knowledge Resource"}</h3>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => setShowForm(false)}
                >
                  Close
                </button>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="c-title">Title *</label>
                  <input
                    id="c-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Distributed Systems Engineering"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="c-author">Author</label>
                  <input
                    id="c-author"
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="Defaults to current admin username"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="c-category">Category *</label>
                  <select
                    id="c-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {Array.from(
                      new Set([
                        "BOOK",
                        "JOURNAL",
                        "RESEARCH",
                        "CLOUD",
                        "PROGRAMMING",
                        "SOA",
                        ...(form.category ? [form.category.toUpperCase()] : []),
                      ])
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="c-access">Access Level</label>
                  <select
                    id="c-access"
                    value={form.accessLevel}
                    onChange={(e) => setForm({ ...form, accessLevel: e.target.value })}
                  >
                    <option value="STUDENT">STUDENT</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="c-level">Difficulty Level</label>
                  <select
                    id="c-level"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="c-duration">Duration</label>
                  <input
                    id="c-duration"
                    type="text"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="e.g., 2.5 Hours"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="c-publisher">Publisher</label>
                  <input
                    id="c-publisher"
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    placeholder="e.g., IEEE Xplore"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="c-year">Publication Year</label>
                  <input
                    id="c-year"
                    type="number"
                    min="1950"
                    max="2035"
                    value={form.publicationYear}
                    onChange={(e) => setForm({ ...form, publicationYear: e.target.value })}
                  />
                </div>
              </div>

              <label className="checkbox-row">
                <input
                  id="c-sub-required"
                  name="subscriptionRequired"
                  type="checkbox"
                  checked={form.subscriptionRequired}
                  onChange={(e) =>
                    setForm({ ...form, subscriptionRequired: e.target.checked })
                  }
                />
                <span>Require active subscription for Student access</span>
              </label>

              <div className="form-field">
                <label htmlFor="c-desc">Description *</label>
                <textarea
                  id="c-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Summary of the learning resource..."
                />
              </div>

              <div className="form-field">
                <label htmlFor="c-objectives">Learning Objectives</label>
                <textarea
                  id="c-objectives"
                  rows={2}
                  value={form.objectives}
                  onChange={(e) => setForm({ ...form, objectives: e.target.value })}
                  placeholder="Key takeaways learners will master..."
                />
              </div>

              <div className="form-field">
                <label htmlFor="c-body">Study Material / Content Body</label>
                <textarea
                  id="c-body"
                  rows={4}
                  value={form.contentBody}
                  onChange={(e) => setForm({ ...form, contentBody: e.target.value })}
                  placeholder="Full lesson notes or abstract displayed when studying..."
                />
              </div>

              {formError && (
                <div className="alert alert-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="modal-actions left">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Resource" : "Publish Resource"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title & Author</th>
                  <th>Category</th>
                  <th>Access</th>
                  <th>Subscription</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredContent.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="table-empty">
                      No content items match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredContent.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        <div className="table-title">{item.title}</div>
                        <div className="table-sub">
                          {item.author} {item.publisher ? `• ${item.publisher}` : ""}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-category">{item.category}</span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            item.accessLevel === "ADMIN" ? "badge-danger" : "badge-success"
                          }`}
                        >
                          {item.accessLevel}
                        </span>
                      </td>
                      <td>
                        {item.subscriptionRequired ? (
                          <span className="badge badge-warning">Required</span>
                        ) : (
                          <span className="badge badge-neutral">Free</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => handleViewContentStats(item)}
                          >
                            Stats
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => openEditForm(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: USERS MANAGEMENT */}
      {activeTab === "users" && (
        <section className="panel">
          <div className="panel-header-row">
            <div>
              <h2>Registered Users</h2>
              <p className="panel-subtitle">
                Live user directory from Auth Service (`GET /api/users`).
              </p>
            </div>
            <input
              id="admin-user-search"
              name="userSearch"
              type="search"
              className="search-input"
              placeholder="Search username, email, or role..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = u.username.toLowerCase() === user.username.toLowerCase();
                  return (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td>
                        <strong>{u.username}</strong> {isSelf && <span className="badge badge-neutral">You</span>}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.role === "ADMIN" ? "badge-danger" : "badge-category"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>{formatTimestamp(u.createdAt)}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={isSelf}
                            onClick={() => handleToggleUserRole(u)}
                          >
                            {u.role === "ADMIN" ? "Set Student" : "Promote Admin"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={isSelf}
                            onClick={() => setDeleteUserTarget(u)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: REPORTS & TELEMETRY */}
      {activeTab === "reports" && (
        <div className="stack-sections">
          <div className="split-panels">
            <section className="panel">
              <h3>Activity Breakdown</h3>
              <p className="panel-subtitle">Distribution of tracked platform interactions.</p>
              {Object.keys(actionBreakdown).length === 0 ? (
                <p className="table-sub">No activity recorded yet.</p>
              ) : (
                <div className="bar-list">
                  {Object.entries(actionBreakdown).map(([action, count]) => (
                    <div className="bar-item" key={action}>
                      <div className="bar-label-row">
                        <span>{action}</span>
                        <strong>{count}</strong>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.round((count / maxActionCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel">
              <h3>Top Accessed Resources</h3>
              <p className="panel-subtitle">Total usage events grouped by content item.</p>
              {!summary?.contentEventCounts ||
              Object.keys(summary.contentEventCounts).length === 0 ? (
                <p className="table-sub">No content usage events recorded yet.</p>
              ) : (
                <div className="bar-list">
                  {Object.entries(summary.contentEventCounts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([cid, count]) => (
                      <div className="bar-item" key={cid}>
                        <div className="bar-label-row">
                          <span>{contentTitleById.get(Number(cid)) || `Content #${cid}`}</span>
                          <strong>{count} events</strong>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>
          </div>

          <section className="panel">
            <div className="panel-header-row">
              <div>
                <h2>Full Usage Audit Trail</h2>
                <p className="panel-subtitle">
                  Complete event stream from Usage Service (`GET /api/usage/all`).
                </p>
              </div>
              <div className="toolbar compact">
                <input
                  id="admin-report-user"
                  name="userFilter"
                  type="search"
                  className="search-input"
                  placeholder="Filter by username..."
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                />
                <select
                  id="admin-report-action"
                  name="actionFilter"
                  aria-label="Filter by action"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                >
                  <option value="ALL">All Actions</option>
                  <option value="ACCESS">ACCESS</option>
                  <option value="READ_START">READ_START</option>
                  <option value="READ_END">READ_END</option>
                  <option value="SUBSCRIBE">SUBSCRIBE</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Resource</th>
                    <th>Duration</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="table-empty">
                        No usage events match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((rec) => (
                      <tr key={rec.id}>
                        <td>#{rec.id}</td>
                        <td>
                          <strong>{rec.username}</strong>
                        </td>
                        <td>
                          <span className={`badge badge-action-${(rec.action || "").toLowerCase()}`}>
                            {rec.action}
                          </span>
                        </td>
                        <td>
                          {rec.contentId
                            ? contentTitleById.get(rec.contentId) || `Content #${rec.contentId}`
                            : "Category / Subscription"}
                        </td>
                        <td>{formatDurationSeconds(rec.durationSeconds)}</td>
                        <td>{formatTimestamp(rec.timestamp)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* CONFIRM DELETE CONTENT MODAL */}
      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>Delete Resource?</h3>
            <p>
              Are you sure you want to permanently delete <strong>{deleteTarget.title}</strong>?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDeleteContent}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE USER MODAL */}
      {deleteUserTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteUserTarget(null)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>Delete User Account?</h3>
            <p>
              Are you sure you want to remove user <strong>{deleteUserTarget.username}</strong>?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleteUserTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDeleteUser}
              >
                Remove User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTENT ENGAGEMENT STATS MODAL */}
      {statsModal && (
        <div className="modal-backdrop" onClick={() => setStatsModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <button
              type="button"
              className="modal-close"
              onClick={() => setStatsModal(null)}
              aria-label="Close modal"
            >
              ×
            </button>
            <span className="badge badge-category">{statsModal.item.category}</span>
            <h2>Engagement Stats: {statsModal.item.title}</h2>
            <div className="modal-stats-row">
              <div>
                <span>Total Accesses</span>
                <strong>{statsModal.stats.totalAccesses}</strong>
              </div>
              <div>
                <span>Total Events</span>
                <strong>{statsModal.stats.totalEvents}</strong>
              </div>
              <div>
                <span>Total Read Time</span>
                <strong>{formatDurationSeconds(statsModal.stats.totalDurationSeconds)}</strong>
              </div>
              <div>
                <span>Unique Users</span>
                <strong>{statsModal.stats.uniqueUsers}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
