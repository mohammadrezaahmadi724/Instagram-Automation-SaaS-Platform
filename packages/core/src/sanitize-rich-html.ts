/** Minimal HTML sanitizer for CMS blog/feature bodies (no script/event handlers). */
export function sanitizeRichHtml(input: string): string {
  let html = input.trim();
  if (!html) return '';
  html = html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '');
  html = html.replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '');
  html = html.replace(/\s(on\w+|style)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/javascript:/gi, '');
  return html;
}