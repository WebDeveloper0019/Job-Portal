import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Plus,
  ShieldCheck,
  UserCog,
  Users,
  LockKeyhole,
  Activity,
  Pencil,
  Trash2,
} from "lucide-react";

const roleStats = [
  {
    title: "Total Roles",
    value: "5",
    icon: ShieldCheck,
  },
  {
    title: "Admin Users",
    value: "12",
    icon: Users,
  },
  {
    title: "Custom Roles",
    value: "2",
    icon: KeyRound,
  },
  {
    title: "Restricted Roles",
    value: "1",
    icon: LockKeyhole,
  },
];

const roles = [
  {
    role: "Super Admin",
    description: "Full platform access and system control.",
    users: 2,
    permissions: "All Modules",
    status: "Active",
  },
  {
    role: "Operations Admin",
    description: "Manage users, jobs and applications.",
    users: 3,
    permissions: "Users + Jobs",
    status: "Active",
  },
  {
    role: "Support Admin",
    description: "Manage complaints and enquiries.",
    users: 4,
    permissions: "Support",
    status: "Active",
  },
  {
    role: "Finance Admin",
    description: "Invoices, transactions and subscriptions.",
    users: 2,
    permissions: "Payments",
    status: "Active",
  },
  {
    role: "Content Manager",
    description: "Blogs, pages and CMS management.",
    users: 1,
    permissions: "CMS",
    status: "Active",
  },
];

const permissionMatrix = [
  {
    role: "Super Admin",
    users: true,
    jobs: true,
    applications: true,
    support: true,
    payments: true,
    cms: true,
  },
  {
    role: "Operations Admin",
    users: true,
    jobs: true,
    applications: true,
    support: false,
    payments: false,
    cms: false,
  },
  {
    role: "Support Admin",
    users: false,
    jobs: false,
    applications: false,
    support: true,
    payments: false,
    cms: false,
  },
  {
    role: "Finance Admin",
    users: false,
    jobs: false,
    applications: false,
    support: false,
    payments: true,
    cms: false,
  },
  {
    role: "Content Manager",
    users: false,
    jobs: false,
    applications: false,
    support: false,
    payments: false,
    cms: true,
  },
];

const accessHistory = [
  {
    action: "Role Updated",
    admin: "Super Admin",
    target: "Support Admin",
    time: "2 Hours Ago",
  },
  {
    action: "Permission Added",
    admin: "Super Admin",
    target: "Finance Admin",
    time: "Today",
  },
  {
    action: "Role Assigned",
    admin: "Operations Admin",
    target: "Content Manager",
    time: "Yesterday",
  },
];

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={18} />
        </div>

        <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
          Active
        </span>
      </div>

      <p className="mt-4 text-xs font-medium text-gray-500">
        {title}
      </p>

      <h3 className="mt-1 text-xl font-bold text-gray-900">
        {value}
      </h3>
    </div>
  );
}

export default function RolePermissionPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <Link
              href="/admin/settings"
              className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              <ArrowLeft size={14} />
              Back to Settings
            </Link>

            <p className="text-xs font-medium text-orange-600">
              Security & Access
            </p>

            <h1 className="mt-1 text-xl font-bold text-gray-900">
              Role & Permission Management
            </h1>

            <p className="mt-1.5 max-w-2xl text-xs text-gray-500">
              Control admin roles, permissions, access rules and platform
              security policies across KitchenJobs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Copy size={14} />
              Clone Role
            </button>

            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Plus size={14} />
              Create Role
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {roleStats.map((item) => (
          <StatCard
            key={item.title}
            icon={item.icon}
            title={item.title}
            value={item.value}
          />
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-gray-900">
            System Roles
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Manage all administrator roles and responsibilities.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {[
                  "Role",
                  "Description",
                  "Users",
                  "Permissions",
                  "Status",
                  "Actions",
                ].map((item) => (
                  <th key={item} className="px-4 py-3 font-semibold">
                    {item}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {roles.map((role) => (
                <tr
                  key={role.role}
                  className="border-b border-gray-100 hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                        <UserCog size={16} />
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900">
                          {role.role}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-600">
                    {role.description}
                  </td>

                  <td className="px-4 py-4 font-medium text-gray-800">
                    {role.users}
                  </td>

                  <td className="px-4 py-4 text-gray-700">
                    {role.permissions}
                  </td>

                  <td className="px-4 py-4">
                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600">
                      {role.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 hover:border-orange-200 hover:text-orange-600">
                        <Pencil size={14} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-red-500 hover:border-red-200">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-gray-900">
            Permission Matrix
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Quick overview of module access for each role.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-center">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {[
                  "Role",
                  "Users",
                  "Jobs",
                  "Applications",
                  "Support",
                  "Payments",
                  "CMS",
                ].map((item) => (
                  <th key={item} className="px-4 py-3">
                    {item}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {permissionMatrix.map((item) => (
                <tr
                  key={item.role}
                  className="border-b border-gray-100 hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4 text-left font-semibold text-gray-900">
                    {item.role}
                  </td>

                  {[
                    item.users,
                    item.jobs,
                    item.applications,
                    item.support,
                    item.payments,
                    item.cms,
                  ].map((value, idx) => (
                    <td key={idx} className="px-4 py-4">
                      {value ? (
                        <Check
                          size={16}
                          className="mx-auto text-green-600"
                        />
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <Activity size={18} />
            </div>

            <div>
              <h2 className="text-base font-bold text-gray-900">
                Access History
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Recent permission and role changes.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {accessHistory.map((item) => (
              <div
                key={item.action}
                className="rounded-lg border border-gray-100 p-3"
              >
                <p className="text-sm font-semibold text-gray-900">
                  {item.action}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {item.admin} → {item.target}
                </p>

                <p className="mt-1 text-[11px] text-gray-400">
                  {item.time}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <ShieldCheck size={18} />
            </div>

            <div>
              <h2 className="text-base font-bold text-gray-900">
                Security Policies
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Access control and approval rules.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {[
              "Only Super Admin can modify permissions",
              "All permission changes are logged",
              "Role deletion requires approval",
              "Restricted actions require OTP verification",
              "Finance access is isolated from support access",
            ].map((policy) => (
              <div
                key={policy}
                className="rounded-lg border border-gray-100 p-3"
              >
                <p className="text-xs font-medium text-gray-700">
                  {policy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}