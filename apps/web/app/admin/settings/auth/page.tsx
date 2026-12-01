import { adminReadAuthMethods } from '../../../../src/admin/auth-methods-service';
import { AuthMethodsPanel } from './auth-methods-panel';

export default async function AdminAuthMethodsPage() {
  const data = await adminReadAuthMethods();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">روش‌های ورود</h1>
      <AuthMethodsPanel initial={data.methods} />
    </div>
  );
}