import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import SupportShell from "@/components/support/SupportShell";
import SupportTicketConversation from "@/components/support/SupportTicketConversation";

export const metadata = { title: "Support request", robots: { index: false, follow: false } };
export default async function SupportRequestPage({ params }) { const user = await getServerAuthUser(); if (!user) redirect("/login?callbackUrl=/support/requests"); const { ticketId } = await params; return <SupportShell user={user} title="Support ticket" description="Review the complete conversation, track its status and reply securely to the KitchenJobs support team."><SupportTicketConversation ticketId={ticketId} user={user} /></SupportShell>; }
