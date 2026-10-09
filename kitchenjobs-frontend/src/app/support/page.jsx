import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, MessageSquarePlus, MessagesSquare } from "lucide-react";
import { getServerAuthUser } from "@/lib/serverAuth";
import SupportShell from "@/components/support/SupportShell";

export const metadata = { title: "Support", robots: { index: false, follow: false } };
export default async function SupportPage() {
  const user = await getServerAuthUser(); if (!user) redirect("/login?callbackUrl=/support");
  const cards = [
    { icon: BookOpen, title: "Find an answer", text: "Search clear, public guides before opening a request.", href: "/help-center", action: "Search help" },
    { icon: MessageSquarePlus, title: "Create a request", text: "Send account-specific details privately to the support team.", href: "/support/new", action: "Get support" },
    { icon: MessagesSquare, title: "Track your requests", text: "Read replies and keep every update in one conversation.", href: "/support/requests", action: "View requests" },
  ];
  return <SupportShell user={user} title={`How can we help, ${user.name?.split(" ")[0] || "there"}?`} description="Start with the help centre for a quick answer, or create a private request when your account needs personal assistance."><div className="grid gap-5 md:grid-cols-3">{cards.map(({ icon: Icon, ...card }) => <Link key={card.title} href={card.href} className="group rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><Icon size={23} /></span><h2 className="mt-5 text-xl font-extrabold">{card.title}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{card.text}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-orange-600">{card.action}<ArrowRight size={15} /></span></Link>)}</div></SupportShell>;
}
