import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  MessageCircleReply,
  MessageSquareText,
  Phone,
  Send,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";

const enquiries = [
  {
    id: "enq-1001",
    name: "Rahul Sharma",
    role: "Candidate",
    userId: "rahul-sharma",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Delhi",
    source: "Help Center",
    subject: "Unable to upload resume",
    status: "Open",
    priority: "High",
    assignedTo: "Support Admin",
    created: "24 Jun 2026",
    message:
      "I am unable to upload my resume from the candidate dashboard. The upload keeps failing after selecting the PDF file.",
  },
  {
    id: "enq-1002",
    name: "Amit Malhotra",
    role: "Recruiter",
    userId: "taj-hotels",
    email: "hr@tajhotels.com",
    phone: "+91 98765 99887",
    location: "Delhi",
    source: "Contact Sales",
    subject: "Need Growth Plan details",
    status: "In Progress",
    priority: "Medium",
    assignedTo: "Sales Admin",
    created: "23 Jun 2026",
    message:
      "We want to understand Growth Plan pricing, featured job credits, resume access limits and invoice process for our hiring team.",
  },
  {
    id: "enq-1003",
    name: "Priya Mehta",
    role: "Candidate",
    userId: "priya-mehta",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    location: "Mumbai",
    source: "Contact Page",
    subject: "OTP not received",
    status: "Pending Reply",
    priority: "High",
    assignedTo: "Support Admin",
    created: "22 Jun 2026",
    message:
      "I am trying to login but I am not receiving OTP on my mobile number. Please help me verify my account.",
  },
];

const conversation = [
  ["User Message", "Initial enquiry received from support form.", "24 Jun 2026, 10:15 AM"],
  ["Auto Reply Sent", "System sent confirmation email to the user.", "24 Jun 2026, 10:16 AM"],
  ["Assigned", "Ticket assigned to Support Admin.", "24 Jun 2026, 10:30 AM"],
  ["Internal Review", "Admin started checking related logs and account details.", "24 Jun 2026, 11:10 AM"],
];

function statusClass(status) {
  if (status === "Open") return "bg-yellow-50 text-yellow-700";
  if (status === "In Progress") return "bg-blue-50 text-blue-700";
  if (status === "Pending Reply") return "bg-orange-50 text-orange-700";
  if (status === "Closed") return "bg-green-50 text-green-700";
  return "bg-gray-50 text-gray-700";
}

function priorityClass(priority) {
  if (priority === "High") return "bg-red-50 text-red-700";
  if (priority === "Medium") return "bg-yellow-50 text-yellow-700";
  return "bg-gray-50 text-gray-700";
}

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={17} />
        </div>
        <div>
          <p className="text-[11px] font-medium text-gray-500">{title}</p>
          <h3 className="mt-0.5 text-sm font-bold text-gray-900">{value}</h3>
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, description, children, action }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default async function ViewEnquiryPage({ params }) {
  const { id } = await params;
  const enquiry = enquiries.find((item) => item.id === id) || enquiries[0];

  const profileLink =
    enquiry.role === "Recruiter"
      ? `/admin/users/recruiters/${enquiry.userId}`
      : `/admin/users/candidates/${enquiry.userId}`;

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/support/enquiries"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to Enquiries
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-medium text-orange-600">Enquiry Details</p>
            <h1 className="mt-1 text-xl font-bold text-gray-900">
              {enquiry.subject}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Enquiry ID: {enquiry.id} • Created {enquiry.created}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(enquiry.status)}`}>
                {enquiry.status}
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${priorityClass(enquiry.priority)}`}>
                {enquiry.priority} Priority
              </span>
              <span className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700">
                {enquiry.source}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Send size={14} />
              Reply
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
              <CheckCircle2 size={14} />
              Close
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <XCircle size={14} />
              Mark Spam
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={MessageSquareText} title="Source" value={enquiry.source} />
        <StatCard icon={Clock3} title="Status" value={enquiry.status} />
        <StatCard icon={UserCheck} title="Assigned To" value={enquiry.assignedTo} />
        <StatCard icon={CalendarDays} title="Created" value={enquiry.created} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="User Information"
          description="User who submitted this enquiry."
          action={
            <Link href={profileLink} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
              View Profile →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <User size={13} className="text-gray-400" /> {enquiry.name}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {enquiry.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Phone size={13} className="text-gray-400" /> {enquiry.phone}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {enquiry.location}
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Ticket Details" description="Support classification and routing details.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">User Type</span>
              <span className="text-xs font-bold text-gray-900">{enquiry.role}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Priority</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityClass(enquiry.priority)}`}>
                {enquiry.priority}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Assigned Admin</span>
              <span className="text-xs font-semibold text-gray-900">{enquiry.assignedTo}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Quick Actions" description="Useful support actions.">
          <div className="space-y-2">
            <button className="w-full rounded-lg border border-gray-200 px-3 py-2 text-left text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              Assign to Support Admin
            </button>
            <button className="w-full rounded-lg border border-gray-200 px-3 py-2 text-left text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              Check Email Logs
            </button>
            <button className="w-full rounded-lg border border-gray-200 px-3 py-2 text-left text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              Check OTP Logs
            </button>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Original Message" description="Message submitted by user.">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <h3 className="text-xs font-bold text-gray-900">{enquiry.subject}</h3>
            <p className="mt-2 text-xs leading-5 text-gray-700">{enquiry.message}</p>
          </div>

          <div className="mt-4">
            <label className="text-xs font-semibold text-gray-700">Internal Note</label>
            <textarea
              rows={5}
              defaultValue="Check user account, related logs and previous support history before replying."
              className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </SectionCard>

        <SectionCard title="Reply To User" description="Draft support reply from admin panel.">
          <textarea
            rows={8}
            defaultValue={`Hi ${enquiry.name},\n\nThank you for contacting KitchenJobs support. We are checking your request regarding "${enquiry.subject}". Our team will update you shortly.\n\nRegards,\nKitchenJobs Support Team`}
            className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />

          <div className="mt-3 flex justify-end">
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Send size={14} />
              Send Reply
            </button>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Conversation Timeline" description="Support activity and response history.">
        <div className="space-y-3">
          {conversation.map(([title, desc, time]) => (
            <div key={title} className="flex gap-3 rounded-lg border border-gray-100 p-3">
              <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                <MessageCircleReply size={14} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">{title}</h4>
                <p className="mt-1 text-xs text-gray-500">{desc}</p>
                <p className="mt-1 text-[11px] font-medium text-gray-400">{time}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
        <h3 className="text-sm font-bold text-gray-900">Connected Support Flow</h3>
        <p className="mt-1 text-xs text-gray-600">
          Enquiry page connects Support → Candidate/Recruiter Profile → Email Logs → OTP Logs, so admin can resolve support requests faster.
        </p>
      </div>
    </div>
  );
}