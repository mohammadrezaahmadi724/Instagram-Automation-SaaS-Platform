import { Card, CardContent } from '@directora/ui';

export function ServiceUnavailable({
  title = 'سرویس موقتاً در دسترس نیست',
  detail = 'اتصال به پایگاه داده برقرار نشد. چند دقیقه بعد دوباره تلاش کنید.',
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <Card className="border-danger/30 bg-surface">
      <CardContent className="flex flex-col gap-2 py-6">
        <p className="text-lg font-semibold text-danger" role="alert">
          {title}
        </p>
        <p className="text-sm leading-7 text-subtle">{detail}</p>
      </CardContent>
    </Card>
  );
}