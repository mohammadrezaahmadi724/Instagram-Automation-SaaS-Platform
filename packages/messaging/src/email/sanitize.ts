export function sanitizeEmailErrorMessage(message: string) {
  const trimmed = message.trim().slice(0, 400);
  return trimmed.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[email]');
}

export function maskEmail(email: string) {
  const at = email.indexOf('@');
  if (at < 2) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at);
  return `${local.slice(0, 2)}***${domain}`;
}