function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderNotificationTemplate(
  template: string,
  vars: Record<string, string>,
  options?: { html?: boolean },
) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
    const raw = vars[key] ?? '';
    return options?.html ? escapeHtml(raw) : raw;
  });
}