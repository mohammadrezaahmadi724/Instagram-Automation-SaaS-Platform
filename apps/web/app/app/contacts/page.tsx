import { Suspense } from 'react';
import { ContactsDataTable } from './contacts-data-table';

export default function ContactsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-3xl font-bold">مخاطبین</h1>
      <Suspense fallback={<p className="text-sm text-muted">در حال بارگذاری…</p>}>
        <ContactsDataTable />
      </Suspense>
    </div>
  );
}