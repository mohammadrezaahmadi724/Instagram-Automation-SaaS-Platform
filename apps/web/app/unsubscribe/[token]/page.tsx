import { UnsubscribeConfirm } from './unsubscribe-confirm';

export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">لغو عضویت</h1>
      <p className="text-sm text-muted">
        با تأیید، دیگر پیام‌های این دسته را دریافت نمی‌کنید. این صفحه فقط درخواست را نشان می‌دهد؛ لغو با فشار دادن دکمه انجام می‌شود.
      </p>
      <UnsubscribeConfirm token={token} />
    </main>
  );
}