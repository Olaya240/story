import { useState } from "react";
import { CheckCircle2, Plus, Shield, XCircle, Edit3, Trash2, X, Check } from "lucide-react";
import { Role } from "@story/shared";
import { toast } from "sonner";

interface RolePermission {
  role: string;
  name: string;
  description: string;
  usersCount: number;
  permissions: {
    manageUsers: boolean;
    manageRoles: boolean;
    manageDepartments: boolean;
    systemSettings: boolean;
    aiSettings: boolean;
    auditLogs: boolean;
    employeeCrud: boolean;
    trainingCrud: boolean;
    surveyCrud: boolean;
    publishNews: boolean;
    companyAnalytics: boolean;
  };
}

const roleData: RolePermission[] = [
  {
    role: "ADMINISTRATOR",
    name: "Platform Administrator",
    description: "Full system governance, security controls, audit logs, and global configuration.",
    usersCount: 3,
    permissions: {
      manageUsers: true,
      manageRoles: true,
      manageDepartments: true,
      systemSettings: true,
      aiSettings: true,
      auditLogs: true,
      employeeCrud: true,
      trainingCrud: true,
      surveyCrud: true,
      publishNews: true,
      companyAnalytics: true,
    },
  },
  {
    role: "HR_MANAGER",
    name: "HR Manager",
    description: "Company-wide HR operations, talent management, surveys, learning & development.",
    usersCount: 14,
    permissions: {
      manageUsers: false,
      manageRoles: false,
      manageDepartments: false,
      systemSettings: false,
      aiSettings: false,
      auditLogs: false,
      employeeCrud: true,
      trainingCrud: true,
      surveyCrud: true,
      publishNews: true,
      companyAnalytics: true,
    },
  },
  {
    role: "DEPARTMENT_MANAGER",
    name: "Department Manager",
    description: "Departmental team oversight, shift readiness, team training, direct report recognition.",
    usersCount: 42,
    permissions: {
      manageUsers: false,
      manageRoles: false,
      manageDepartments: false,
      systemSettings: false,
      aiSettings: false,
      auditLogs: false,
      employeeCrud: false,
      trainingCrud: false,
      surveyCrud: false,
      publishNews: false,
      companyAnalytics: false,
    },
  },
  {
    role: "EMPLOYEE",
    name: "Employee",
    description: "Personal workspace, self-service learning, career roadmap, personal goals.",
    usersCount: 1189,
    permissions: {
      manageUsers: false,
      manageRoles: false,
      manageDepartments: false,
      systemSettings: false,
      aiSettings: false,
      auditLogs: false,
      employeeCrud: false,
      trainingCrud: false,
      surveyCrud: false,
      publishNews: false,
      companyAnalytics: false,
    },
  },
];

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RolePermission[]>(roleData);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RolePermission | null>(null);

  // Form state
  const [roleCode, setRoleCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState({
    manageUsers: false,
    manageRoles: false,
    manageDepartments: false,
    systemSettings: false,
    aiSettings: false,
    auditLogs: false,
    employeeCrud: false,
    trainingCrud: false,
    surveyCrud: false,
    publishNews: false,
    companyAnalytics: false,
  });

  const togglePermissionInRole = (roleKey: string, permKey: keyof RolePermission["permissions"]) => {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.role === roleKey) {
          const updatedPerms = { ...r.permissions, [permKey]: !r.permissions[permKey] };
          toast.success(`Permission "${String(permKey)}" updated for ${r.name}`);
          return { ...r, permissions: updatedPerms };
        }
        return r;
      })
    );
  };

  const openCreateModal = () => {
    setEditingRole(null);
    setRoleCode("");
    setName("");
    setDescription("");
    setPermissions({
      manageUsers: false,
      manageRoles: false,
      manageDepartments: false,
      systemSettings: false,
      aiSettings: false,
      auditLogs: false,
      employeeCrud: true,
      trainingCrud: false,
      surveyCrud: false,
      publishNews: true,
      companyAnalytics: false,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (r: RolePermission) => {
    setEditingRole(r);
    setRoleCode(r.role);
    setName(r.name);
    setDescription(r.description);
    setPermissions({ ...r.permissions });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !roleCode.trim()) {
      toast.error("Role name and code are required");
      return;
    }

    if (editingRole) {
      setRoles((prev) =>
        prev.map((r) => (r.role === editingRole.role ? { ...r, name, description, permissions } : r))
      );
      toast.success(`Role "${name}" updated successfully`);
    } else {
      const newRole: RolePermission = {
        role: roleCode.toUpperCase().replace(/\s+/g, "_"),
        name,
        description,
        usersCount: 0,
        permissions,
      };
      setRoles((prev) => [...prev, newRole]);
      toast.success(`Role "${name}" created successfully`);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (roleCode: string, roleName: string) => {
    if (confirm(`Are you sure you want to delete role "${roleName}"?`)) {
      setRoles((prev) => prev.filter((r) => r.role !== roleCode));
      toast.success(`Role "${roleName}" removed`);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin • Governance</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Roles & Access Control (RBAC)</h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure system access roles, permission boundaries, and capability matrices across Story Connect.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-gray-800 transition-colors shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C9A227]" />
          Create Custom Role
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {roles.map((r) => (
          <div key={r.role} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-2xs space-y-4 relative group">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center font-bold">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">{r.name}</h3>
                  <span className="text-xs font-semibold text-gray-400">{r.usersCount} Assigned Users</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                  {r.role}
                </span>
                <button
                  onClick={() => openEditModal(r)}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                  title="Edit Role"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {r.role !== "ADMINISTRATOR" && (
                  <button
                    onClick={() => handleDelete(r.role, r.name)}
                    className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete Role"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">{r.description}</p>

            <div className="pt-2 border-t border-gray-100 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                Capability Matrix <span className="text-[10px] text-gray-400 font-normal">(Click to toggle)</span>
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(Object.keys(r.permissions) as Array<keyof RolePermission["permissions"]>).map((permKey) => {
                  const active = r.permissions[permKey];
                  return (
                    <button
                      key={permKey}
                      onClick={() => togglePermissionInRole(r.role, permKey)}
                      className="flex items-center gap-2 text-left p-1.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      {active ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-300 shrink-0" />
                      )}
                      <span className={active ? "text-gray-900 font-medium capitalize" : "text-gray-400 capitalize"}>
                        {permKey.replace(/([A-Z])/g, " $1")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CRUD Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">
                {editingRole ? "Edit Role & Permissions" : "Create Custom Role"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Role Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Concierge Supervisor"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Role Code ID
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingRole}
                    value={roleCode}
                    onChange={(e) => setRoleCode(e.target.value)}
                    placeholder="e.g. CONCIERGE_LEAD"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 disabled:bg-gray-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Responsibilities and permission scopes..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Permissions Matrix
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs border border-gray-100 p-3 rounded-xl max-h-48 overflow-y-auto">
                  {(Object.keys(permissions) as Array<keyof typeof permissions>).map((key) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={permissions[key]}
                        onChange={(e) =>
                          setPermissions((p) => ({ ...p, [key]: e.target.checked }))
                        }
                        className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                      />
                      <span className="capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  {editingRole ? "Update Role" : "Save Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
