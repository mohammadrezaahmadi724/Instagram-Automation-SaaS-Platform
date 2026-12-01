const secretPattern = /(api[_-]?key|token|password|secret|authorization)/i;

export function sanitizeSmsErrorMessage(input: string, secrets: string[] = []) {
  let message = input.slice(0, 500);
  for (const secret of secrets) {
    if (!secret || secret.length < 4) continue;
    message = message.split(secret).join('••••');
  }
  if (secretPattern.test(message)) {
    return 'خطای سرویس‌دهندهٔ پیامک';
  }
  return message;
}