import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import SupportShell from "@/components/support/SupportShell";
import SupportTicketList from "@/components/support/SupportTicketList";

export const metadata = { title: "My support requests", robots: { index: false, follow: false } };
export default async function SupportRequestsPage() { const user = await getServerAuthUser(); if (!user) redirect("/login?callbackUrl=/support/requests"); return <SupportShell user={user} title="My support requests" description="Track statuses, read support replies and continue the conversation in one place."><SupportTicketList /></SupportShell>; }
