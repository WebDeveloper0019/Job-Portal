"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  Filter,
  Mail,
  MessageCircle,
  Phone,
  Search,
  User,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const statusLabels = {
  new: "New",
  in_progress: "In Progress",
  resolved: "Resolved",
  spam: "Spam",
};

const statusClass = {
  new: "bg-yellow-50 text-yellow-700",
  in_progress: "bg-blue-50 text-blue-700",
  resolved: "bg-green-50 text-green-700",
  spam: "bg-red-50 text-red-700",
};

const priorityClass = {
  high: "bg-red-50 text-red-700",
  normal: "bg-gray-100 text-gray-700",
};

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "-";

export default function AdminEnquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");

  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: "20", page: String(pagination.page || 1) });
    if (keyword.trim()) params.set("keyword", keyword.trim());
    if (status !== "all") params.set("status", status);
    if (type !== "all") params.set("type", type);
    return params.toString();
  }, [keyword, status, type, pagination.page]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch(`/admin/inquiries?${query}`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load enquiries.");
        }
        if (!active) return;
        setInquiries(result.data?.inquiries || []);
        setStats(result.data?.stats || {});
        setPagination((current) => ({ ...current, ...(result.data?.pagination || {}) }));
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load enquiries.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [query]);

  const updateStatus = async (id, nextStatus) => {
    try {
      const response = await apiFetch(`/admin/inquiries/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update enquiry.");
      }
      setInquiries((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: result.data?.inquiry?.status || nextStatus } : item
        )
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to update enquiry.");
    }
  };

  const cards = [
    { title: "Total Enquiries", value: stats.total || 0, icon: MessageCircle },
    { title: "New", value: stats.new || 0, icon: Clock3 },
    { title: "Resolved", value: stats.resolved || 0, icon: CheckCircle2 },
    { title: "Employer Leads", value: stats.sales || 0, icon: Building2 },
  ];

  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Support</p>
          <h1 className="mt-1 text-2xl font-black text-gray-950">Enquiries</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-gray-500">
            Real inbox for candidate support messages and recruiter sales enquiries submitted from public forms.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Icon size={18} />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500">{item.title}</p>
              <h3 className="mt-1 text-2xl font-black text-gray-900">
                {Number(item.value).toLocaleString("en-IN")}
              </h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-black text-gray-900">Enquiry Inbox</h2>
            <p className="mt-1 text-xs text-gray-500">Search, filter and resolve live support tickets.</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={keyword}
                onChange={(event) => {
                  setPagination((current) => ({ ...current, page: 1 }));
                  setKeyword(event.target.value);
                }}
                placeholder="Search enquiries..."
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-64"
              />
            </div>
            <select
              value={status}
              onChange={(event) => {
                setPagination((current) => ({ ...current, page: 1 }));
                setStatus(event.target.value);
              }}
              className="rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold outline-none focus:border-orange-400"
            >
              <option value="all">All status</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="spam">Spam</option>
            </select>
            <select
              value={type}
              onChange={(event) => {
                setPagination((current) => ({ ...current, page: 1 }));
                setType(event.target.value);
              }}
              className="rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold outline-none focus:border-orange-400"
            >
              <option value="all">All types</option>
              <option value="contact">Support</option>
              <option value="sales">Sales</option>
            </select>
            <div className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold text-gray-500">
              <Filter size={14} />
              {pagination.total || 0} found
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase text-gray-500">
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">Subject</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Received</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-sm font-bold text-gray-500">Loading enquiries...</td></tr>
              ) : null}
              {!loading && inquiries.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-sm font-bold text-gray-500">No enquiries found.</td></tr>
              ) : null}
              {!loading && inquiries.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        {item.type === "sales" ? <Building2 size={16} /> : <User size={16} />}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-gray-900">{item.name}</p>
                        <p className="text-[11px] capitalize text-gray-500">{item.type === "sales" ? "Recruiter lead" : "Support"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-[11px] font-medium text-gray-800"><Mail size={12} className="text-gray-400" />{item.email}</p>
                    {item.phone ? <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500"><Phone size={12} className="text-gray-400" />{item.phone}</p> : null}
                  </td>
                  <td className="max-w-xs truncate px-3 py-3 text-xs font-medium text-gray-800">{item.subject}</td>
                  <td className="px-3 py-3 text-xs font-bold capitalize text-gray-700">{item.type}</td>
                  <td className="px-3 py-3 text-xs text-gray-700">{formatDate(item.createdAt)}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${priorityClass[item.priority] || priorityClass.normal}`}>{item.priority}</span></td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusClass[item.status] || statusClass.new}`}>{statusLabels[item.status] || item.status}</span></td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/kj-ops-console/support/enquiries/${item.id}`} className="rounded-md border border-gray-200 p-1.5 hover:border-orange-200 hover:text-orange-600"><Eye size={13} /></Link>
                      {item.status !== "resolved" ? <button onClick={() => updateStatus(item.id, "resolved")} className="rounded-md border border-gray-200 p-1.5 text-green-600 hover:bg-green-50"><CheckCircle2 size={13} /></button> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
