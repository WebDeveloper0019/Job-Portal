import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ShieldCheck,
  UserCog,
  UserPlus,
  Clock3,
  LockKeyhole,
} from "lucide-react";

const stats = [
  {
    title: "Total Admins",
    value: "18",
    change: "+3",
    icon: UserCog,
  },
  {
    title: "Active Admins",
    value: "14",
    change: "+2",
    icon: ShieldCheck,
  },
  {
    title: "Pending Invites",
    value: "4",
    change: "+1",
    icon: UserPlus,
  },
  {
    title: "Role Changes",
    value: "26",
    change: "This Month",
    icon: Clock3,
  },
];

const adminUsers = [
  {
    name: "Musharof Khan",
    role: "Super Admin",
    email: "musharof@kitchenjobs.in",
    phone: "+91 98765 43210",
    department: "Platform Owner",
    permissions: "Full Access",
    lastLogin: "Today, 10:42 AM",
    status: "Active",
  },
  {
    name: "Anjali Sharma",
    role: "Admin Manager",
    email: "anjali@kitchenjobs.in",
    phone: "+91 98765 11223",
    department: "User Management",
    permissions: "Users, Jobs, CMS",
    lastLogin: "Yesterday, 6:20 PM",
    status: "Active",
  },
  {
    name: "Rohit Verma",
    role: "Verification Admin",
    email: "rohit@kitchenjobs.in",
    phone: "+91 99887 76655",
    department: "Verification",
    permissions: "Recruiters, Documents",
    lastLogin: "23 Jun, 9:15 AM",
    status: "Pending",
  },
  {
    name: "Neha Kapoor",
    role: "Support Admin",
    email: "neha@kitchenjobs.in",
    phone: "+91 91234 56780",
    department: "Support",
    permissions: "Tickets, Complaints",
    lastLogin: "20 Jun, 4:05 PM",
    status: "Suspended",
  },
];

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">
            User Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Admin Users
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Manage internal admin accounts, roles, permissions, access levels,
            login activity and security controls from one professional admin
            view.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <UserPlus size={16} />
            Invite Admin
          </button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Icon size={22} />
                </div>

                <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-gray-500">
                {item.title}
              </p>

              <h3 className="mt-1 text-2xl font-bold text-gray-900">
                {item.value}
              </h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Admin Access Control
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Review admin details, permissions, security status and quick
              actions.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search admins..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-72"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={16} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Admin</th>
                <th className="px-4 py-4 font-semibold">Contact</th>
                <th className="px-4 py-4 font-semibold">Department</th>
                <th className="px-4 py-4 font-semibold">Permissions</th>
                <th className="px-4 py-4 font-semibold">Last Login</th>
                <th className="px-4 py-4 font-semibold">Security</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {adminUsers.map((admin) => (
                <tr
                  key={admin.email}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700">
                        {admin.name.charAt(0)}
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900">
                          {admin.name}
                        </p>
                        <p className="text-sm text-gray-500">{admin.role}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {admin.email}
                    </p>
                    <p className="text-sm text-gray-500">{admin.phone}</p>
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {admin.department}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {admin.permissions}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {admin.lastLogin}
                  </td>

                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                      <LockKeyhole size={13} />
                      2FA Enabled
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        admin.status === "Active"
                          ? "bg-green-50 text-green-600"
                          : admin.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {admin.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        <Eye size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-green-600 transition hover:bg-green-50">
                        <CheckCircle2 size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-red-500 transition hover:bg-red-50">
                        <XCircle size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Security Review
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            3 admin accounts need password rotation or permission review.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">Role Audit</h3>
          <p className="mt-2 text-sm text-gray-500">
            26 permission updates were made by super admins this month.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Pending Invitations
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            4 invited admin users have not completed account setup.
          </p>
        </div>
      </div>
    </div>
  );
}