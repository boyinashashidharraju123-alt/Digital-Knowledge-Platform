/**
 * Local-storage backed ID generators for frontend demo registration.
 * Customer IDs: sequential starting at 100 (e.g. 100, 101, 102 …)
 * Employee IDs: sequential starting at 2400030001 (10 digits, starts with 24)
 *
 * Password hashing: simple djb2-style char-code hash stored as a hex string.
 * This is a FRONTEND DEMO only — never transmit unhashed passwords to a real backend.
 */

/** Deterministic non-cryptographic hash safe for all Unicode passwords. */
function hashPassword(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
    h = h >>> 0; // keep unsigned 32-bit
  }
  // Also fold in length so "abc" and "abc\0" differ
  return (h ^ (str.length * 0x9e3779b9)) >>> 0;
}

function pwHash(password) {
  return hashPassword(password).toString(16).padStart(8, "0");
}

const REG_KEY = "dkp_registrations"; // array of registered users

function loadRegistry() {
  try {
    return JSON.parse(localStorage.getItem(REG_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveRegistry(registry) {
  localStorage.setItem(REG_KEY, JSON.stringify(registry));
}

export function getRegistry() {
  return loadRegistry();
}

/** Generate the next unique Customer ID (short numeric, starts at 100). */
export function generateCustomerId() {
  const registry = loadRegistry();
  const customerIds = registry
    .filter((r) => r.idType === "CUSTOMER")
    .map((r) => Number(r.userId));

  const max = customerIds.length > 0 ? Math.max(...customerIds) : 99;
  return String(max + 1);
}

/** Generate the next unique Employee ID (10-digit, starts with 24). */
export function generateEmployeeId() {
  const registry = loadRegistry();
  const employeeIds = registry
    .filter((r) => r.idType === "EMPLOYEE")
    .map((r) => Number(r.userId));

  const base = 2400030001;
  const max = employeeIds.length > 0 ? Math.max(...employeeIds) : base - 1;
  return String(max + 1);
}

/**
 * Register a new user locally. Returns { ok, userId, error }.
 * Does NOT make any backend call.
 */
export function localRegister({ fullName, email, phone, password, userType }) {
  const registry = loadRegistry();

  // Duplicate email check
  const dup = registry.find(
    (r) => r.email.toLowerCase() === email.toLowerCase()
  );
  if (dup) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const idType = userType === "EMPLOYEE" ? "EMPLOYEE" : "CUSTOMER";
  const userId =
    idType === "EMPLOYEE" ? generateEmployeeId() : generateCustomerId();

  registry.push({
    userId,
    idType,
    fullName,
    email,
    phone,
    // Simple hash — frontend demo only
    _pwHash: pwHash(password),
  });

  saveRegistry(registry);
  return { ok: true, userId, idType };
}

/**
 * Attempt a local registry login (frontend demo only).
 * Returns { ok, user } or { ok: false, error }.
 */
export function localLogin(userId, password) {
  const registry = loadRegistry();
  const record = registry.find((r) => r.userId === userId.trim());

  if (!record) {
    return { ok: false, error: "No account found for this ID." };
  }

  const matches = pwHash(password) === record._pwHash;
  if (!matches) {
    return { ok: false, error: "Incorrect password." };
  }

  return {
    ok: true,
    user: {
      id: record.userId,
      username: record.userId,
      fullName: record.fullName,
      email: record.email,
      role: record.idType === "EMPLOYEE" ? "ADMIN" : "STUDENT",
      idType: record.idType,
    },
  };
}
