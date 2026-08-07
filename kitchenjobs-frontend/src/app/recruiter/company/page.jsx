"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Building2, ImagePlus, Loader2, MapPin, Plus, Save, UserPlus, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const emptyOutlet = { name: "", code: "", type: "restaurant", city: "", state: "", pincode: "" };
const emptyCompanyForm = { headline: "", description: "", companySize: "", foundedYear: "", benefits: "", culture: "" };
const inviteRoles = [
  { value: "recruiter", label: "Recruiter" },
  { value: "admin", label: "Admin", ownerOnly: true },
  { value: "hr_admin", label: "HR admin", ownerOnly: true },
  { value: "hiring_manager", label: "Hiring manager" },
  { value: "interviewer", label: "Interviewer" },
  { value: "billing", label: "Billing", ownerOnly: true },
  { value: "viewer", label: "Viewer" },
];

export default function RecruiterCompanyPage() {
  const [workspace, setWorkspace] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [members, setMembers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [mode, setMode] = useState("normal");
  const [invite, setInvite] = useState({ email: "", role: "recruiter" });
  const [outlet, setOutlet] = useState(emptyOutlet);
  const [companyForm, setCompanyForm] = useState(emptyCompanyForm);
  const [mediaCaption, setMediaCaption] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/companies/mine");
      const result = await readApiJson(response, "Unable to load your company workspace.");
      const activeWorkspaces = (result.data?.memberships || []).filter((item) => item.status === "active" && item.company);
      setWorkspaces(activeWorkspaces);
      const activeCompanyId = result.data?.activeCompanyId;
      const active = activeWorkspaces.find((item) => item.company.id === activeCompanyId) || activeWorkspaces[0];
      setInvitations((result.data?.memberships || []).filter((item) => item.status === "invited" && item.company));
      setWorkspace(active || null);
      setMode(active?.company?.accountMode || "normal");
      if (active?.company) setCompanyForm({
        headline: active.company.headline || "",
        description: active.company.description || "",
        companySize: active.company.companySize || "",
        foundedYear: active.company.foundedYear || "",
        benefits: (active.company.benefits || []).join("\n"),
        culture: (active.company.culture || []).join("\n"),
      });
      if (active) {
        const [membersResponse, locationsResponse] = await Promise.all([
          apiFetch(`/companies/${active.company.id}/members`),
          apiFetch(`/companies/${active.company.id}/locations`),
        ]);
        const membersResult = await readApiJson(membersResponse, "Unable to load company members.");
        const locationsResult = await readApiJson(locationsResponse, "Unable to load company outlets.");
        setMembers(membersResult.data?.members || []);
        setLocations(locationsResult.data?.locations || []);
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to load your company workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { loadWorkspace(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const showResult = (nextMessage = "") => { setMessage(nextMessage); setError(""); };

  const acceptInvitation = async (membershipId) => {
    if (working) return;
    setWorking("accept");
    try {
      const response = await apiFetch(`/companies/invitations/${membershipId}/accept`, { method: "POST" });
      const result = await readApiJson(response, "Unable to accept this invitation.");
      showResult(result.message || "Company invitation accepted.");
      await loadWorkspace();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const activateWorkspace = async (companyId) => {
    if (!companyId || companyId === workspace?.company?.id || working) return;
    setWorking("workspace");
    try {
      const response = await apiFetch(`/companies/${companyId}/activate`, { method: "POST" });
      await readApiJson(response, "Unable to switch company workspace.");
      await loadWorkspace();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const saveMode = async () => {
    if (!workspace || working) return;
    setWorking("mode");
    try {
      const hiringUseCase = {
        normal: "own_business",
        enterprise: "company_team",
        agency: "client_hiring",
      }[mode];
      const response = await apiFetch("/recruiter/onboarding/hiring-mode", {
        method: "PATCH",
        body: JSON.stringify({ hiringUseCase }),
      });
      const result = await readApiJson(response, "Unable to update company mode.");
      setWorkspace((current) => ({
        ...current,
        company: {
          ...current.company,
          accountMode: result.data?.accountMode || current.company.accountMode,
        },
      }));
      showResult(result.message || "Hiring mode updated.");
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const saveCompanyProfile = async () => {
    if (!workspace || working) return;
    setWorking("profile");
    try {
      const lines = (value) => value.split("\n").map((item) => item.trim()).filter(Boolean);
      const response = await apiFetch(`/companies/${workspace.company.id}`, { method: "PATCH", body: JSON.stringify({
        headline: companyForm.headline.trim(),
        description: companyForm.description.trim(),
        companySize: companyForm.companySize,
        foundedYear: companyForm.foundedYear ? Number(companyForm.foundedYear) : undefined,
        benefits: lines(companyForm.benefits),
        culture: lines(companyForm.culture),
      }) });
      const result = await readApiJson(response, "Unable to save company profile.");
      setWorkspace((current) => ({ ...current, company: { ...current.company, ...result.data?.company } }));
      showResult("Public company profile updated.");
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const uploadCompanyImage = async (file, kind) => {
    if (!workspace || !file || working) return;
    setWorking(kind);
    try {
      const body = new FormData();
      body.append(kind === "cover" ? "coverImage" : "media", file);
      if (kind === "media") body.append("caption", mediaCaption.trim());
      const response = await apiFetch(`/companies/${workspace.company.id}/${kind === "cover" ? "cover-image" : "media"}`, { method: "POST", body, timeoutMs: 30000 });
      const result = await readApiJson(response, "Unable to upload company image.");
      showResult(result.message || "Image submitted for moderation.");
      setMediaCaption("");
      await loadWorkspace();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const inviteMember = async () => {
    if (!workspace || !invite.email.trim() || working) return;
    const selectedRole = inviteRoles.find((item) => item.value === invite.role);
    if (!selectedRole || (selectedRole.ownerOnly && workspace.role !== "owner")) {
      setError("Only the company owner can invite members to a privileged role.");
      return;
    }
    setWorking("invite");
    try {
      const response = await apiFetch(`/companies/${workspace.company.id}/members`, { method: "POST", body: JSON.stringify(invite) });
      const result = await readApiJson(response, "Unable to invite this recruiter.");
      showResult(result.message || "Recruiter invited.");
      setInvite({ email: "", role: "recruiter" });
      await loadWorkspace();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const createOutlet = async () => {
    if (!workspace || !outlet.name.trim() || !outlet.city.trim() || working) return;
    setWorking("outlet");
    try {
      const response = await apiFetch(`/companies/${workspace.company.id}/locations`, { method: "POST", body: JSON.stringify({ name: outlet.name, code: outlet.code, type: outlet.type, address: { city: outlet.city, state: outlet.state, pincode: outlet.pincode, country: "India" } }) });
      const result = await readApiJson(response, "Unable to add this outlet.");
      showResult(result.message || "Outlet created.");
      setOutlet(emptyOutlet);
      await loadWorkspace();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  if (loading) return <div className="grid min-h-[480px] place-items-center"><Loader2 className="animate-spin text-orange-500" size={34} /></div>;
  if (!workspace) return <div className="mx-auto max-w-4xl space-y-4 p-6">{invitations.map((item) => <div key={item.id} className="flex items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-5"><div><h2 className="font-black text-blue-950">Join {item.company.name}</h2><p className="text-sm text-blue-700">Invited as {item.role?.replaceAll("_", " ")}</p></div><button onClick={() => acceptInvitation(item.id)} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white">Accept</button></div>)}<div className="rounded-2xl border border-orange-100 bg-white p-8"><h1 className="text-2xl font-black">Complete company details first</h1><p className="mt-2 text-sm text-gray-500">Your company workspace is created automatically from recruiter settings.</p></div></div>;
  const canChangeMode = workspace.role === "owner";
  const coverPreviewUrl =
    workspace.company.coverImageReview?.pendingUrl || workspace.company.coverImage;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-5 py-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-orange-600">Company workspace</p><h1 className="mt-1 text-3xl font-black">{workspace.company.name}</h1><p className="mt-2 text-sm text-gray-500">Normal mode keeps hiring simple. Enterprise mode enables teams, roles and multiple outlets on the same company record.</p></div>{workspaces.length > 1 ? <label className="text-sm font-bold text-gray-700">Active workspace<select value={workspace.company.id} onChange={(event) => activateWorkspace(event.target.value)} className="mt-2 block h-11 min-w-56 rounded-xl border border-gray-200 bg-white px-3 font-medium">{workspaces.map((item) => <option key={item.id} value={item.company.id}>{item.company.name} — {item.role}</option>)}</select></label> : null}</div>
      {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
      {message ? <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-700">{message}</div> : null}
      {workspace.company.accountMode === "agency" && !workspace.company.verified ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-800">Agency mode is selected. Client hiring access remains restricted until company verification is approved.</div> : null}
      {invitations.map((item) => <div key={item.id} className="flex flex-col justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center"><div><p className="font-black text-blue-950">Invitation to join {item.company.name}</p><p className="text-sm text-blue-700">Role: {item.role?.replaceAll("_", " ")}</p></div><button onClick={() => acceptInvitation(item.id)} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white">Accept invitation</button></div>)}

      <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3"><Building2 className="text-orange-500" /><div><h2 className="text-lg font-black">Hiring mode</h2><p className="text-sm text-gray-500">This changes the experience, not the underlying company or historical data.</p></div></div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[{ value: "normal", title: "Normal recruiter", text: "One owner, simple dashboard and direct hiring." }, { value: "enterprise", title: "Enterprise company", text: "Hiring team, roles, outlets and centralized control." }, { value: "agency", title: "Recruitment agency", text: "Agency identity ready for authorized client workflows." }].map((item) => <button key={item.value} type="button" disabled={!canChangeMode} onClick={() => setMode(item.value)} className={`rounded-xl border p-4 text-left disabled:cursor-not-allowed disabled:opacity-60 ${mode === item.value ? "border-orange-500 bg-orange-50" : "border-gray-200"}`}><span className="font-black">{item.title}</span><span className="mt-2 block text-xs leading-5 text-gray-500">{item.text}</span></button>)}
        </div>
        {canChangeMode ? <button onClick={saveMode} disabled={working === "mode"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{working === "mode" ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Save hiring mode</button> : <p className="mt-4 text-xs font-semibold text-gray-500">Only the company owner can change hiring mode.</p>}
      </section>

      <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3"><Building2 className="text-orange-500" /><div><h2 className="text-lg font-black">Public company profile</h2><p className="text-sm text-gray-500">This content helps candidates understand the workplace before applying.</p></div></div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="md:col-span-2"><span className="text-sm font-bold">Profile headline</span><input value={companyForm.headline} onChange={(event) => setCompanyForm((current) => ({ ...current, headline: event.target.value }))} maxLength={200} placeholder="A clear one-line employer proposition" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm" /></label>
          <label className="md:col-span-2"><span className="text-sm font-bold">About the company</span><textarea value={companyForm.description} onChange={(event) => setCompanyForm((current) => ({ ...current, description: event.target.value }))} maxLength={5000} rows={6} className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm" /></label>
          <label><span className="text-sm font-bold">Company size</span><select value={companyForm.companySize} onChange={(event) => setCompanyForm((current) => ({ ...current, companySize: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm"><option value="">Not shared</option>{["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"].map((value) => <option key={value}>{value}</option>)}</select></label>
          <label><span className="text-sm font-bold">Founded year</span><input type="number" min="1800" max="2200" value={companyForm.foundedYear} onChange={(event) => setCompanyForm((current) => ({ ...current, foundedYear: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm" /></label>
          <label><span className="text-sm font-bold">Benefits</span><textarea value={companyForm.benefits} onChange={(event) => setCompanyForm((current) => ({ ...current, benefits: event.target.value }))} rows={5} placeholder={"Staff meals\nAccommodation\nTraining"} className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm" /></label>
          <label><span className="text-sm font-bold">Culture and values</span><textarea value={companyForm.culture} onChange={(event) => setCompanyForm((current) => ({ ...current, culture: event.target.value }))} rows={5} placeholder={"Teamwork\nLearning\nGuest-first service"} className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm" /></label>
        </div>
        <button onClick={saveCompanyProfile} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white"><Save size={16} /> Save public profile</button>
      </section>

      <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3"><ImagePlus className="text-orange-500" /><div><h2 className="text-lg font-black">Cover and workplace media</h2><p className="text-sm text-gray-500">Images become public only after KitchenJobs moderation.</p></div></div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-dashed border-gray-300 p-4"><p className="text-sm font-black">Company cover image</p>{coverPreviewUrl ? <div className="mt-3 flex h-40 w-full items-center justify-center overflow-hidden rounded-lg bg-gray-100"><Image src={coverPreviewUrl} alt="Company cover preview" width={960} height={360} unoptimized className="h-full w-full object-contain" /></div> : <div className="mt-3 grid h-40 place-items-center rounded-lg bg-gray-50 text-sm font-semibold text-gray-400">No cover image uploaded</div>}<p className="mt-2 text-xs text-gray-500">Status: {workspace.company.coverImageReview?.status || (workspace.company.coverImage ? "approved" : "none")}{workspace.company.coverImageReview?.status === "pending" ? " · Showing your newly uploaded preview" : ""}</p><label className="mt-3 inline-flex cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white">{working === "cover" ? "Uploading..." : "Upload cover"}<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={working === "cover"} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; uploadCompanyImage(file, "cover"); }} /></label></div>
          <div className="rounded-xl border border-dashed border-gray-300 p-4"><p className="text-sm font-black">Workplace photo</p><input value={mediaCaption} onChange={(event) => setMediaCaption(event.target.value)} maxLength={200} placeholder="Photo caption" className="mt-3 h-10 w-full rounded-lg border border-gray-200 px-3 text-sm" /><label className="mt-3 inline-flex cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white">Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => uploadCompanyImage(event.target.files?.[0], "media")} /></label></div>
        </div>
        {workspace.company.mediaManagement?.length ? <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">{workspace.company.mediaManagement.map((item) => <div key={item._id} className="overflow-hidden rounded-xl border border-gray-200"><Image src={item.url} alt="" width={240} height={160} unoptimized className="h-24 w-full object-cover" /><div className="p-2"><p className="truncate text-xs font-bold">{item.caption || "Workplace photo"}</p><p className="mt-1 text-[11px] capitalize text-gray-500">{item.moderationStatus}</p></div></div>)}</div> : null}
      </section>

      {workspace.company.accountMode !== "normal" ? <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3"><Users className="text-orange-500" /><div><h2 className="text-lg font-black">Hiring team</h2><p className="text-sm text-gray-500">{members.length} member(s) · Your role: {workspace.role}</p></div></div>
          <div className="mt-5 space-y-2">{members.map((member) => <div key={member._id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><div><p className="text-sm font-bold">{member.user?.name || "Recruiter"}</p><p className="text-xs text-gray-500">{member.user?.email}</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-bold capitalize">{member.role?.replaceAll("_", " ")} · {member.status}</span></div>)}</div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_150px_auto]"><input value={invite.email} onChange={(event) => setInvite((current) => ({ ...current, email: event.target.value }))} placeholder="Recruiter account email" className="h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400" /><select value={invite.role} onChange={(event) => setInvite((current) => ({ ...current, role: event.target.value }))} className="h-11 rounded-xl border border-gray-200 px-3 text-sm">{inviteRoles.filter((item) => !item.ownerOnly || workspace.role === "owner").map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><button onClick={inviteMember} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-bold text-white"><UserPlus size={16} /> Invite</button></div>
        </section>

        <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3"><MapPin className="text-orange-500" /><div><h2 className="text-lg font-black">Locations and outlets</h2><p className="text-sm text-gray-500">Attach jobs to the actual workplace.</p></div></div>
          <div className="mt-5 space-y-2">{locations.map((location) => <div key={location._id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><div><p className="text-sm font-bold">{location.name}</p><p className="text-xs text-gray-500">{location.address?.city}{location.address?.state ? `, ${location.address.state}` : ""}</p></div><span className="text-xs font-bold capitalize text-gray-500">{location.type?.replaceAll("_", " ")}</span></div>)}</div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><input value={outlet.name} onChange={(event) => setOutlet((current) => ({ ...current, name: event.target.value }))} placeholder="Outlet name" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" /><input value={outlet.code} onChange={(event) => setOutlet((current) => ({ ...current, code: event.target.value }))} placeholder="Code (optional)" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" /><input value={outlet.city} onChange={(event) => setOutlet((current) => ({ ...current, city: event.target.value }))} placeholder="City" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" /><input value={outlet.state} onChange={(event) => setOutlet((current) => ({ ...current, state: event.target.value }))} placeholder="State" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" /></div>
          <button onClick={createOutlet} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white"><Plus size={16} /> Add outlet</button>
        </section>
      </div> : null}
    </div>
  );
}
