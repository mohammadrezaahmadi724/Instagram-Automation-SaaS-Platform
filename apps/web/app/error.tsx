'use client';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 bg-background px-4 py-12 text-center text-foreground">
      <h1 className="text-3xl font-extrabold">نمایش صفحه ممکن نشد</h1>
      <p className="text-sm leading-7 text-subtle">
        خطای غیرمنتظره رخ داد. اگر تکرار شد با پشتیبانی تماس بگیرید.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        تلاش دوباره
      </button>
    </main>
  );
}
