import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import { getSafeCallbackUrl } from "@/lib/authNavigation";

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const intent = params?.intent;
  const notice = params?.passwordChanged === "1"
    ? "Your password was changed successfully. Sign in again on this device."
    : params?.passwordCreated === "1"
      ? "Your password was created successfully. You can now sign in with it."
    : "";
  const callbackUrl = getSafeCallbackUrl(params?.callbackUrl, intent);
  return (
    <AuthLayout>
      <LoginForm callbackUrl={callbackUrl} intent={intent} notice={notice} />
    </AuthLayout>
  );
}
