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
