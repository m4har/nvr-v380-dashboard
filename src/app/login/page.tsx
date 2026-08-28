import { boot } from "@/lib/boot";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  await boot();
  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-medium tracking-tight">NVR</h1>
        <LoginForm />
      </div>
    </div>
  );
}
