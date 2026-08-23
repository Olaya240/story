import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { Building2, Check, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";

interface DepartmentInfo { id: string; name: string; code: string | null; createdAt: string; employeeCount: number; averageSatisfaction: number | null; averageTrainingCompletion: number | null; }
interface DepartmentResponse { department: DepartmentInfo; }
type DepartmentPayload = { name: string; code: string | null };

const metric = (value: number | null) => value === null ? "Data unavailable" : `${value}%`;
const errorMessage = (error: unknown) => (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? "Department could not be saved. Please try again.";

export default function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentInfo | null>(null);
  const [form, setForm] = useState<DepartmentPayload>({ name: "", code: null });
  const { data, isLoading, isError } = useQuery<{ data: DepartmentInfo[] }>({ queryKey: ["departments"], queryFn: () => fetcher("/departments") });
  const departments = useMemo(() => data?.data ?? [], [data?.data]);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["departments"] });
  const save = useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: DepartmentPayload }) => id ? (await api.patch<DepartmentResponse>(`/departments/${id}`, payload)).data : (await api.post<DepartmentResponse>("/departments", payload)).data,
    onSuccess: async (_response, variables) => { await invalidate(); toast.success(`Department "${variables.payload.name}" ${variables.id ? "updated" : "created"}.`); setIsModalOpen(false); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/departments/${id}`); },
    onSuccess: async () => { await invalidate(); toast.success("Department removed."); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const filtered = useMemo(() => departments.filter((department) => `${department.name} ${department.code ?? ""}`.toLowerCase().includes(searchQuery.toLowerCase())), [departments, searchQuery]);
  const openCreate = () => { setEditingDepartment(null); setForm({ name: "", code: null }); setIsModalOpen(true); };
  const openEdit = (department: DepartmentInfo) => { setEditingDepartment(department); setForm({ name: department.name, code: department.code }); setIsModalOpen(true); };
  const handleDelete = (department: DepartmentInfo) => { if (confirm(`Delete department "${department.name}"? Departments with employees or course mappings cannot be deleted.`)) remove.mutate(department.id); };

  return <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin • Organization</p><h1 className="text-3xl font-extrabold text-gray-900 mt-1">Global Departments</h1><p className="text-sm text-gray-500 mt-1">Manage persisted business units. Department heads and locations are not recorded by the current data model.</p></div><button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-gray-800"><Plus className="w-4 h-4 text-[#C9A227]" />Create Department</button></div>
    <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-2xs"><Search className="w-4 h-4 text-gray-400 ml-2" /><input type="search" placeholder="Search by department name or code..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-full text-sm outline-none text-gray-800 placeholder-gray-400" />{searchQuery && <button onClick={() => setSearchQuery("")} className="text-xs text-gray-400 hover:text-gray-600 px-2">Clear</button>}</div>
    {isError ? <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">Departments could not be loaded. Refresh the page and try again.</div> : isLoading ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-52 animate-pulse rounded-2xl bg-slate-100" />)}</div> : filtered.length ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">{filtered.map((department) => <div key={department.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs space-y-3"><div className="flex items-center justify-between"><div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center"><Building2 className="w-5 h-5" /></div><div className="flex items-center gap-2"><span className="text-xs font-bold text-gray-900 bg-gray-100 px-2.5 py-0.5 rounded-full">{department.employeeCount} Staff</span><button onClick={() => openEdit(department)} className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100" title="Edit Department"><Edit3 className="w-3.5 h-3.5" /></button><button disabled={remove.isPending} onClick={() => handleDelete(department)} className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" title="Delete Department"><Trash2 className="w-3.5 h-3.5" /></button></div></div><div><h3 className="font-extrabold text-gray-900 text-base">{department.name}</h3><p className="text-xs text-gray-400 mt-0.5">Code: <span className="text-gray-700 font-semibold">{department.code ?? "Not recorded"}</span></p></div><div className="pt-2 border-t border-gray-100 space-y-1.5 text-xs"><div className="flex justify-between text-gray-500"><span>Employee satisfaction</span><span className="font-bold text-emerald-600">{metric(department.averageSatisfaction)}</span></div><div className="flex justify-between text-gray-500"><span>Training completion</span><span className="font-bold text-gray-900">{metric(department.averageTrainingCompletion)}</span></div></div></div>)}</div> : <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center text-sm text-gray-500">No departments match this search.</div>}
    {isModalOpen && createPortal(<div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-md flex items-center justify-center p-4"><div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5"><div className="flex items-center justify-between border-b border-gray-100 pb-3"><h3 className="font-bold text-lg text-gray-900">{editingDepartment ? "Edit Department" : "Create New Department"}</h3><button disabled={save.isPending} onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"><X className="w-5 h-5" /></button></div><form onSubmit={(event) => { event.preventDefault(); if (!form.name.trim()) { toast.error("Department name is required."); return; } save.mutate({ id: editingDepartment?.id, payload: { name: form.name.trim(), code: form.code?.trim() || null } }); }} className="space-y-4"><div><label className="block text-xs font-semibold text-gray-700 mb-1">Department Name</label><input required disabled={save.isPending} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500" /></div><div><label className="block text-xs font-semibold text-gray-700 mb-1">Department Code <span className="font-normal text-gray-400">(optional)</span></label><input disabled={save.isPending} value={form.code ?? ""} onChange={(event) => setForm({ ...form, code: event.target.value || null })} placeholder="e.g. ROOMS" className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500" /></div><p className="text-xs text-gray-400">The current database does not record a department head, location, or manually entered KPI values.</p><div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100"><button type="button" disabled={save.isPending} onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600">Cancel</button><button type="submit" disabled={save.isPending} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold disabled:opacity-60"><Check className="w-4 h-4 text-emerald-400" />{save.isPending ? "Saving…" : editingDepartment ? "Update Department" : "Save Department"}</button></div></form></div></div>, document.body)}
  </div>;
}
