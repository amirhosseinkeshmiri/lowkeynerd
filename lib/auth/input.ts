const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 320 && emailPattern.test(email) ? email : null;
}

export function normalizeCode(value: unknown) {
  return typeof value === "string" && /^\d{6}$/.test(value) ? value : null;
}
