/**
 * Input validation utilities.
 * Returns error string if invalid, undefined if valid.
 */

export function validateUsername(username: string): string | undefined {
  const trimmed = username.trim();
  if (!trimmed) return 'Username is required.';
  if (trimmed.length < 3) return 'Username must be at least 3 characters.';
  if (trimmed.length > 32) return 'Username must be 32 characters or fewer.';
  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return 'Username can only contain letters, numbers, underscores, dots, and hyphens.';
  }
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password is too long.';
  return undefined;
}

export function validateMessage(text: string): string | undefined {
  const trimmed = text.trim();
  if (!trimmed) return 'Message cannot be empty.';
  if (trimmed.length > 10_000) return 'Message is too long (max 10,000 characters).';
  return undefined;
}

/** Sanitize a string for safe display (strip control characters) */
export function sanitizeDisplayText(text: string): string {
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}
