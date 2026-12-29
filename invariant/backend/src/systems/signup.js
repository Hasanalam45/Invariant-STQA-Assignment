// Sign-up validator.
//
// Rules: a username is 3-20 characters after normalising, an email needs
// one "@" with a dot in the domain, and a password needs 8 or more
// characters with an upper-case letter, a lower-case letter and a digit.
// Injected bug: the length check is written as "length <= 8 is too short",
// so a valid 8-character password is rejected.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(name) {
  return name.trim().toLowerCase().replace(/\s+/g, '_');
}

export function validate({ username = '', email = '', password = '' } = {}, { bug = false } = {}) {
  const errors = [];
  const user = normalizeUsername(username);
  const userLength = [...user].length;
  if (userLength < 3 || userLength > 20) errors.push('username must be 3-20 characters');
  if (!EMAIL.test(email)) errors.push('email is not valid');

  // Count characters (code points), not UTF-16 units: '𐀀'.length is 2.
  // Hypothesis found this one on its own: "000000𐀀" (7 characters) used to pass.
  const length = [...password].length;
  const tooShort = bug ? length <= 8 : length < 8;
  if (tooShort) errors.push('password must be at least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('password needs an upper-case letter');
  if (!/[a-z]/.test(password)) errors.push('password needs a lower-case letter');
  if (!/[0-9]/.test(password)) errors.push('password needs a digit');

  return { ok: errors.length === 0, errors, username: user };
}

export function run(payload = {}, { bug = false } = {}) {
  if (payload.normalize !== undefined) return { username: normalizeUsername(payload.normalize) };
  return validate(payload, { bug });
}
