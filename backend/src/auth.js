import bcrypt from "bcryptjs";
import crypto from "node:crypto";

// Admin credentials come from environment variables — never hardcode them.
// ADMIN_PASSWORD_HASH should be a bcrypt hash, generated once with:
//   node -e "console.log(require('bcryptjs').hashSync('your-password', 10))"
const IS_PROD = process.env.NODE_ENV === "production";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || null;

// Plain-text fallback password (ADMIN_KEY). In production there is NO built-in
// default: if neither ADMIN_PASSWORD_HASH nor ADMIN_KEY is set, admin login is
// disabled entirely rather than accepting a password that's visible in this repo.
const FALLBACK_PASSWORD =
  process.env.ADMIN_KEY || (IS_PROD ? null : "change-me-before-deploy");

if (!ADMIN_PASSWORD_HASH && !FALLBACK_PASSWORD) {
  console.warn(
    "⚠️  Admin login is DISABLED: set ADMIN_PASSWORD_HASH (recommended) or ADMIN_KEY in the environment."
  );
} else if (!ADMIN_PASSWORD_HASH && IS_PROD) {
  console.warn("⚠️  Admin login is using plain-text ADMIN_KEY. Set ADMIN_PASSWORD_HASH instead.");
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function verifyAdminCredentials(username, password) {
  if (typeof username !== "string" || typeof password !== "string") return false;
  if (!safeEqual(username, ADMIN_USERNAME)) return false;
  if (ADMIN_PASSWORD_HASH) {
    return bcrypt.compareSync(password, ADMIN_PASSWORD_HASH);
  }
  if (!FALLBACK_PASSWORD) return false;
  return safeEqual(password, FALLBACK_PASSWORD);
}

export function requireAdminSession(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ error: "Not logged in" });
}
