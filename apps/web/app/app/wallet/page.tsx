import { WalletPanel } from './wallet-panel';

export default function WalletPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <h1 className="text-3xl font-bold">کیف پول</h1>
      <WalletPanel />
    </div>
  );
}