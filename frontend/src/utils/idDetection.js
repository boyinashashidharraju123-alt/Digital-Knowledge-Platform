/**
 * Detects whether a User ID belongs to a Customer or an Employee.
 * - Customer ID: Short sequential numeric ID (1 to 999999, e.g. 123, 124, 125)
 * - Employee ID: Exactly 10 digits starting with "24" (e.g. 2400030001)
 */
export function detectUserIdType(rawId) {
  const id = (rawId || "").trim();

  if (!id) {
    return {
      type: "EMPTY",
      label: "",
      isValid: false,
    };
  }

  if (/^24\d{8}$/.test(id)) {
    return {
      type: "EMPLOYEE",
      label: "Employee ID detected",
      isValid: true,
    };
  }

  if (/^[1-9]\d{0,5}$/.test(id)) {
    return {
      type: "CUSTOMER",
      label: "Customer ID detected",
      isValid: true,
    };
  }

  return {
    type: "INVALID",
    label: "Invalid ID format",
    isValid: false,
  };
}

const DEMO_ID_TO_USERNAME = {
  "2400030001": "admin",
  "123": "student",
  "124": "researcher",
};

/**
 * Maps known demo numeric IDs to their seeded backend usernames
 * (admin, student, researcher) while passing newly registered numeric IDs through as-is.
 */
export function resolveBackendUsername(userId) {
  const clean = (userId || "").trim();
  return DEMO_ID_TO_USERNAME[clean] || clean;
}
