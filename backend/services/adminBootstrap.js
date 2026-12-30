import crypto from 'crypto';
import User from '../models/User.js';

// Admin bootstrap configuration. Everything is overridable through the backend
// environment (see backend/.env.example); the defaults exist so a fresh clone
// still starts with a working Admin account.
const DEFAULT_ADMIN_EMAIL = 'admin@rentnest.com';
const DEFAULT_ADMIN_NAME = 'Admin';
const DEFAULT_ADMIN_PHONE = '0000000000';
// Development fallback, only used when ADMIN_PASSWORD is not configured. It is
// never written to a log, an API response or the frontend bundle.
const FALLBACK_ADMIN_PASSWORD = 'Admin@12345';

// Same id convention as authController.registerUser.
function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

// Same userId convention as the User model / registration flow.
function generateUserId() {
  return `USR_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

const isDuplicateKeyError = (error) => error?.code === 11000 || error?.code === 11001;

// Serialises repeated calls inside one process (e.g. a reload) so the check runs
// once and can never create two admins from this process.
let bootstrapPromise = null;

/**
 * Ensures the database contains at least one Admin account.
 *
 * - Runs after the MongoDB connection is established and before the server
 *   starts listening.
 * - If an Admin already exists, nothing is created, updated or reset.
 * - If no Admin exists, exactly one is created through the normal User model,
 *   so the bcrypt hashing hook and the userId generation apply unchanged.
 *
 * Throws (and therefore aborts startup, see server.js) when the Admin cannot be
 * created, because a fresh database is unusable without an Admin.
 */
export const ensureAdminExists = async () => {
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    const existingAdmin = await User.findOne({ role: 'Admin' });
    if (existingAdmin) {
      return { created: false };
    }

    const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
    const name = (process.env.ADMIN_NAME || DEFAULT_ADMIN_NAME).trim();
    const phone = (process.env.ADMIN_PHONE || DEFAULT_ADMIN_PHONE).trim();
    const configuredPassword = process.env.ADMIN_PASSWORD;
    const password = configuredPassword || FALLBACK_ADMIN_PASSWORD;

    if (!configuredPassword) {
      console.warn(
        '[AdminBootstrap] ADMIN_PASSWORD is not set - using the documented development default. '
        + 'Set ADMIN_PASSWORD in backend/.env before deploying.'
      );
    }

    // The email is a unique index, so an address already taken by a normal
    // account cannot be reused for the Admin.
    const emailOwner = await User.findOne({ email });
    if (emailOwner) {
      throw new Error(
        `Admin bootstrap failed: the configured ADMIN_EMAIL (${email}) is already used by a ${emailOwner.role} account. `
        + 'Set a different ADMIN_EMAIL in backend/.env.'
      );
    }

    try {
      // User.create() runs the schema hooks: the password is hashed with the same
      // bcrypt(10) round used by registration/login, and userId is generated.
      await User.create({
        _id: generateId('u'),
        userId: generateUserId(),
        name,
        email,
        password,
        role: 'Admin',
        phone
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        // Another instance bootstrapped at the same time; keep the first Admin.
        const adminNow = await User.findOne({ role: 'Admin' });
        if (adminNow) return { created: false };
      }
      throw error;
    }

    // The password is intentionally not logged, only the account it belongs to.
    console.log(`[AdminBootstrap] No Admin found - created the Admin account for ${email}.`);
    return { created: true, email };
  })();

  return bootstrapPromise;
};

/** Test helper: forgets the memoised run so the next call re-checks the database. */
export const resetAdminBootstrapState = () => {
  bootstrapPromise = null;
};

export default ensureAdminExists;
