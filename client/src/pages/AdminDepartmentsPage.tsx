import { useState } from "react";
import { Building2, Plus, Search, Trash2, Edit3, X, Check } from "lucide-react";
import { toast } from "sonner";

interface DepartmentInfo {
  id: string;
  name: string;
  head: string;
  employeeCount: number;
  satisfactionScore: number;
  trainingCompletion: number;
  location: string;
}

const initialDepartments: DepartmentInfo[] = [
  { id: "d1", name: "Rooms", head: "Redoine El Fakir", employeeCount: 385, satisfactionScore: 86, trainingCompletion: 88, location: "All Properties" },
  { id: "d2", name: "Food & Beverage", head: "Chef Jean-Luc", employeeCount: 420, satisfactionScore: 80, trainingCompletion: 82, location: "All Properties" },
  { id: "d3", name: "Guest Relations", head: "Sophia Laurent", employeeCount: 195, satisfactionScore: 92, trainingCompletion: 94, location: "All Properties" },
  { id: "d4", name: "Spa & Wellbeing", head: "Elena Rostova", employeeCount: 140, satisfactionScore: 88, trainingCompletion: 90, location: "Harbor & Alps" },
  { id: "d5", name: "Finance & Control", head: "Alae Chebir", employeeCount: 85, satisfactionScore: 86, trainingCompletion: 91, location: "HQ" },
  { id: "d6", name: "People & Culture", head: "Sophia Laurent", employeeCount: 45, satisfactionScore: 94, trainingCompletion: 96, location: "Global" },
  { id: "d7", name: "Marketing", head: "Saad Melouni", employeeCount: 62, satisfactionScore: 84, trainingCompletion: 89, location: "HQ" },
  { id: "d8", name: "Engineering & Safety", head: "Arthur Pendelton", employeeCount: 150, satisfactionScore: 85, trainingCompletion: 92, location: "All Properties" },
];

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentInfo[]>(initialDepartments);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentInfo | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [head, setHead] = useState("");
  const [employeeCount, setEmployeeCount] = useState<number>(50);
  const [location, setLocation] = useState("All Properties");
  const [satisfactionScore, setSatisfactionScore] = useState<number>(90);
  const [trainingCompletion, setTrainingCompletion] = useState<number>(88);

  const filteredDepts = departments.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.head.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingDept(null);
    setName("");
    setHead("");
    setEmployeeCount(50);
    setLocation("All Properties");
    setSatisfactionScore(90);
    setTrainingCompletion(88);
    setIsModalOpen(true);
  };

  const openEditModal = (dept: DepartmentInfo) => {
    setEditingDept(dept);
    setName(dept.name);
    setHead(dept.head);
    setEmployeeCount(dept.employeeCount);
    setLocation(dept.location);
    setSatisfactionScore(dept.satisfactionScore);
    setTrainingCompletion(dept.trainingCompletion);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !head.trim()) {
      toast.error("Department name and head are required");
      return;
    }

    if (editingDept) {
      setDepartments((prev) =>
        prev.map((d) =>
          d.id === editingDept.id
            ? { ...d, name, head, employeeCount, location, satisfactionScore, trainingCompletion }
            : d
        )
      );
      toast.success(`Department "${name}" updated successfully`);
    } else {
      const newDept: DepartmentInfo = {
        id: `d-${Date.now()}`,
        name,
        head,
        employeeCount,
        satisfactionScore,
        trainingCompletion,
        location,
      };
      setDepartments((prev) => [newDept, ...prev]);
      toast.success(`Department "${name}" created successfully`);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (id: string, deptName: string) => {
    if (confirm(`Are you sure you want to delete department "${deptName}"?`)) {
      setDepartments((prev) => prev.filter((d) => d.id !== id));
      toast.success(`Department "${deptName}" removed`);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin • Organization</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Global Departments</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage corporate business units, department heads, and cross-property staffing distribution.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-gray-800 transition-colors shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C9A227]" />
          Create Department
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-2xs">
        <Search className="w-4 h-4 text-gray-400 ml-2" />
        <input
          type="text"
          placeholder="Search by department name, head, or location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-sm outline-none text-gray-800 placeholder-gray-400"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="text-xs text-gray-400 hover:text-gray-600 px-2"
          >
            Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredDepts.map((dept) => (
          <div key={dept.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs space-y-3 relative group">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-900 bg-gray-100 px-2.5 py-0.5 rounded-full">
                  {dept.employeeCount} Staff
                </span>
                <button
                  onClick={() => openEditModal(dept)}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                  title="Edit Department"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(dept.id, dept.name)}
                  className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Delete Department"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-extrabold text-gray-900 text-base">{dept.name}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Head: <span className="text-gray-700 font-semibold">{dept.head}</span>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Location: <span className="text-gray-600">{dept.location}</span>
              </p>
            </div>

            <div className="pt-2 border-t border-gray-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-500">
                <span>Satisfaction</span>
                <span className="font-bold text-emerald-600">{dept.satisfactionScore}%</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Training Progress</span>
                <span className="font-bold text-gray-900">{dept.trainingCompletion}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CRUD Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">
                {editingDept ? "Edit Department" : "Create New Department"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Department Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Concierge & Guest Services"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Department Head
                </label>
                <input
                  type="text"
                  required
                  value={head}
                  onChange={(e) => setHead(e.target.value)}
                  placeholder="e.g. Marc Dubois"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Employee Count
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={employeeCount}
                    onChange={(e) => setEmployeeCount(Number(e.target.value))}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Location / Scope
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="All Properties"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Satisfaction (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={satisfactionScore}
                    onChange={(e) => setSatisfactionScore(Number(e.target.value))}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Training Progress (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={trainingCompletion}
                    onChange={(e) => setTrainingCompletion(Number(e.target.value))}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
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
                  {editingDept ? "Update Department" : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
