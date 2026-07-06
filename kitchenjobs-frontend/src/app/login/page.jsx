import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import { getSafeCallbackUrl } from "@/lib/authNavigation";

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const intent = params?.intent;
  const callbackUrl = getSafeCallbackUrl(params?.callbackUrl, intent);
  return (
    <AuthLayout>
      <LoginForm callbackUrl={callbackUrl} intent={intent} />
    </AuthLayout>
  );
}
