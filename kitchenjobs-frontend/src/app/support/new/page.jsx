import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import SupportShell from "@/components/support/SupportShell";
import NewSupportTicketForm from "@/components/support/NewSupportTicketForm";

export const metadata = { title: "Create support request", robots: { index: false, follow: false } };
export default async function NewSupportRequestPage({ searchParams }) { const params = await searchParams; const initialSubject = String(params?.subject || "").trim().slice(0, 180); const returnPath = initialSubject ? `/support/new?subject=${encodeURIComponent(initialSubject)}` : "/support/new"; const user = await getServerAuthUser(); if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(returnPath)}`); return <SupportShell user={user} title="Create a support request" description="Share the problem once and follow every reply from your private support inbox."><NewSupportTicketForm role={user.role} initialSubject={initialSubject} /></SupportShell>; }
