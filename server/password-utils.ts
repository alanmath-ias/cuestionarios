import crypto from "crypto";

const SCRYPT_PREFIX = "scrypt$";
const KEY_LENGTH = 64;

/**
 * Returns true if the stored password is already hashed using our scrypt format.
 */
export function isPasswordHashed(stored?: string | null): boolean {
  return typeof stored === "string" && stored.startsWith(SCRYPT_PREFIX);
}

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 * Output format: `scrypt$<saltHex>$<hashHex>`
 */
export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, KEY_LENGTH).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Verifies a plaintext password against either:
 * - our `scrypt$<salt>$<hash>` format (constant-time), or
 * - a legacy plaintext password (constant-time via sha256 digest comparison).
 */
export function verifyPassword(plain: string, stored?: string | null): boolean {
  if (!plain || !stored || typeof stored !== "string") return false;

  if (isPasswordHashed(stored)) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const [, salt, storedHex] = parts;
    if (!salt || !storedHex) return false;
    try {
      const derivedBuf = crypto.scryptSync(plain, salt, KEY_LENGTH);
      const storedBuf = Buffer.from(storedHex, "hex");
      if (derivedBuf.length !== storedBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, storedBuf);
    } catch {
      return false;
    }
  }

  // Legacy plaintext fallback (to be transparently upgraded on login)
  const plainDigest = crypto.createHash("sha256").update(plain).digest();
  const storedDigest = crypto.createHash("sha256").update(stored).digest();
  return crypto.timingSafeEqual(plainDigest, storedDigest);
}
