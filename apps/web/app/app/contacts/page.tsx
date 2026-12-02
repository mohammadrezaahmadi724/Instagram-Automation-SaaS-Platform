import { PhasePlaceholder } from '../../../src/components/phase-placeholder';

export default function ContactsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">مخاطبین</h1>
      <PhasePlaceholder
        title="هنوز مخاطبی ثبت نشده"
        description="تگ، فیلتر، یادداشت و ورود/خروج اکسل در"
        phase="07c-2"
        primaryHref="/app/automations/new?kind=auto"
        primaryLabel="ساخت پاسخ خودکار"
      />
    </div>
  );
}