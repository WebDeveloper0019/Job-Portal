import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import SupportShell from "@/components/support/SupportShell";
import NewSupportTicketForm from "@/components/support/NewSupportTicketForm";

export const metadata = { title: "Create support request", robots: { index: false, follow: false } };
export default async function NewSupportRequestPage() { const user = await getServerAuthUser(); if (!user) redirect("/login?callbackUrl=/support/new"); return <SupportShell user={user} title="Create a support request" description="Share the problem once and follow every reply from your private support inbox."><NewSupportTicketForm role={user.role} /></SupportShell>; }
