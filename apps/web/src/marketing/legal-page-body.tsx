import { sanitizeRichHtml } from '@directora/core';

export function LegalPageBody({ body }: { body: string }) {
  const paragraphs = body
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!paragraphs.length) {
    return <p className="text-muted">محتوای این صفحه هنوز منتشر نشده است.</p>;
  }
  return (
    <div className="flex flex-col gap-4 text-muted leading-7">
      {paragraphs.map((paragraph) => {
        const html = sanitizeRichHtml(paragraph);
        if (html.includes('<')) {
          return (
            <div
              key={paragraph.slice(0, 40)}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return <p key={paragraph.slice(0, 40)}>{paragraph}</p>;
      })}
    </div>
  );
}