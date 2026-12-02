import { PhasePlaceholder } from '../../../src/components/phase-placeholder';

export default function WalletPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">کیف پول</h1>
      <PhasePlaceholder
        title="کیف پول"
        description="مدل تراکنش و موجودی (ریال صحیح) در migration جدا در"
        phase="07c-2"
      />
    </div>
  );
}