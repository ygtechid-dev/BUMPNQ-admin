import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  department?: string;
}

interface User {
  id: number;
  full_name: string;
  employee_id: string;
  department: string;
  position: string;
}

interface TaskTemplate {
  id: number;
  title: string;
  description: string;
  category: string;
  department: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface UserTaskAssignment {
  id: number;
  user_id: number;
  task_template_id: number;
  assigned_at: string;
  is_active: boolean;
  users: User;
  task_templates: TaskTemplate;
}

interface NewTaskData {
  title: string;
  description: string;
  category: string;
  department: string;
}

const TASK_CATEGORIES = [
  'Penjualan',
  'Pembelian',
  'Stok Barang',
  'Keuangan',
  'Pemasaran',
  'Customer Service',
  'Gudang',
  'Pengiriman',
  'Teknologi',
  'Sumber Daya Manusia',
  'Kebersihan & Perawatan',
  'Operasional',
  'Laporan & Dokumentasi',
  'Administrasi',
  'Lainnya'
];


export default function TaskManagementPage() {
  // Tab State
  const [activeTab, setActiveTab] = useState<'templates' | 'assignments'>('templates');

  // Task Templates State
  const [tasks, setTasks] = useState<TaskTemplate[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<TaskTemplate[]>([]);
  const [selectedTask, setSelectedTask] = useState<TaskTemplate | null>(null);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [showTaskDetailModal, setShowTaskDetailModal] = useState(false);
  const [newTaskData, setNewTaskData] = useState<NewTaskData>({
    title: '',
    description: '',
    category: '',
    department: '',
  });
  const [editTaskData, setEditTaskData] = useState<Partial<TaskTemplate>>({});
  const [searchTaskTerm, setSearchTaskTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // User Task Assignments State
  const [assignments, setAssignments] = useState<UserTaskAssignment[]>([]);
  const [filteredAssignments, setFilteredAssignments] = useState<UserTaskAssignment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<UserTaskAssignment | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showAssignmentDetailModal, setShowAssignmentDetailModal] = useState(false);
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    user_id: '',
    task_template_id: '',
  });
  const [bulkAssignment, setBulkAssignment] = useState({
    department: '',
    task_template_ids: [] as number[],
  });
  const [searchAssignmentTerm, setSearchAssignmentTerm] = useState("");

  // Common State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  const { user: authUser } = useAuth() as { user: AuthUser | null };

  // ============================================
  // FETCH DATA FUNCTIONS
  // ============================================

  const fetchTasks = async () => {
    try {
      const response = await fetch('https://api.bumpnqweb.my.id/api/task-templates');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const data = await response.json();
      let filteredData = data.task_templates || [];
      
      if (authUser?.department) {
        if (authUser.department.toUpperCase() === 'BUMPNQ') {
          filteredData = data.task_templates;
        } else {
          filteredData = data.task_templates.filter(
            (task: TaskTemplate) => 
              task.department === null || 
              task.department === '' || 
              task.department?.toUpperCase() === authUser.department?.toUpperCase()
          );
        }
      }
      
      setTasks(filteredData);
      setFilteredTasks(filteredData);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      throw error;
    }
  };

  const fetchAssignments = async () => {
    try {
      const assignmentsResponse = await fetch('https://api.bumpnqweb.my.id/api/user-task-assignments');
      const assignmentsData = await assignmentsResponse.json();

      const usersResponse = await fetch('https://api.bumpnqweb.my.id/api/users?limit=500');
      const usersData = await usersResponse.json();

      let filteredAssignments = assignmentsData.assignments || [];
      let filteredUsers = usersData.users || [];

      if (authUser?.department && authUser.department.toUpperCase() !== 'BUMPNQ') {
        filteredAssignments = assignmentsData.assignments.filter(
          (assignment: UserTaskAssignment) =>
            assignment.users?.department?.toUpperCase() === authUser.department?.toUpperCase()
        );

        filteredUsers = usersData.users.filter(
          (user: User) => user.department?.toUpperCase() === authUser.department?.toUpperCase()
        );
      }

      setAssignments(filteredAssignments);
      setFilteredAssignments(filteredAssignments);
      setUsers(filteredUsers);
    } catch (error) {
      console.error('Error fetching assignments:', error);
      throw error;
    }
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      await Promise.all([fetchTasks(), fetchAssignments()]);
    } catch (error) {
      setError('Gagal memuat data. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Apply filters for tasks
  useEffect(() => {
    let filtered = tasks;

    if (searchTaskTerm) {
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(searchTaskTerm.toLowerCase()) ||
        task.description.toLowerCase().includes(searchTaskTerm.toLowerCase()) ||
        task.category.toLowerCase().includes(searchTaskTerm.toLowerCase()) ||
        (task.department && task.department.toLowerCase().includes(searchTaskTerm.toLowerCase()))
      );
    }

    if (filterCategory) {
      filtered = filtered.filter(task => task.category === filterCategory);
    }

    if (filterStatus) {
      filtered = filtered.filter(task => 
        filterStatus === 'active' ? task.is_active : !task.is_active
      );
    }

    setFilteredTasks(filtered);
  }, [searchTaskTerm, filterCategory, filterStatus, tasks]);

  // Search assignments
  const handleSearchAssignments = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchAssignmentTerm(term);

    const filtered = assignments.filter(assignment =>
      assignment.users.full_name.toLowerCase().includes(term) ||
      assignment.users.employee_id.toLowerCase().includes(term) ||
      assignment.task_templates.title.toLowerCase().includes(term) ||
      assignment.task_templates.category.toLowerCase().includes(term) ||
      assignment.users.department.toLowerCase().includes(term)
    );
    setFilteredAssignments(filtered);
  };

  // ============================================
  // TASK TEMPLATE FUNCTIONS
  // ============================================

  const handleCreateTask = async () => {
    if (!newTaskData.title || !newTaskData.category) {
      alert('Title dan Category wajib diisi.');
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch('https://api.bumpnqweb.my.id/api/task-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskData.title,
          description: newTaskData.description,
          category: newTaskData.category,
          department: newTaskData.department || null,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal membuat task');

      alert('Task template berhasil dibuat!');
      setShowCreateTaskModal(false);
      setNewTaskData({ title: '', description: '', category: '', department: '' });
      fetchTasks();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Error membuat task');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateTask = async () => {
    if (!selectedTask) return;

    setIsUpdating(true);
    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/task-templates/${selectedTask.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTaskData.title,
          description: editTaskData.description,
          category: editTaskData.category,
          department: editTaskData.department || null,
          is_active: editTaskData.is_active,
        }),
      });

      if (!response.ok) throw new Error('Gagal memperbarui task');

      alert("Task template berhasil diperbarui!");
      setShowEditTaskModal(false);
      setSelectedTask(null);
      setEditTaskData({});
      fetchTasks();
    } catch (error) {
      alert("Error memperbarui task");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (window.confirm("Yakin ingin menghapus task template ini?")) {
      try {
        const response = await fetch(`https://api.bumpnqweb.my.id/api/task-templates/${id}`, {
          method: 'DELETE',
        });
        
        if (!response.ok) throw new Error('Gagal menghapus task');
        
        alert("Task template berhasil dihapus!");
        fetchTasks();
      } catch (error) {
        alert("Error menghapus task");
      }
    }
  };

  const handleToggleTaskActive = async (task: TaskTemplate) => {
    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/task-templates/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !task.is_active }),
      });

      if (!response.ok) throw new Error('Gagal update status');

      alert(`Task ${!task.is_active ? 'diaktifkan' : 'dinonaktifkan'}!`);
      fetchTasks();
    } catch (error) {
      alert('Error update status');
    }
  };

  // ============================================
  // ASSIGNMENT FUNCTIONS
  // ============================================

  const handleAssign = async () => {
    if (!newAssignment.user_id || !newAssignment.task_template_id) {
      alert('Silakan pilih user dan task.');
      return;
    }

    setIsAssigning(true);
    try {
      const response = await fetch('https://api.bumpnqweb.my.id/api/user-task-assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: parseInt(newAssignment.user_id),
          task_template_id: parseInt(newAssignment.task_template_id),
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal assign task');

      alert('Task berhasil di-assign!');
      setShowAssignModal(false);
      setNewAssignment({ user_id: '', task_template_id: '' });
      fetchAssignments();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Error assign task');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkAssignment.department || bulkAssignment.task_template_ids.length === 0) {
      alert('Silakan pilih department dan minimal 1 task.');
      return;
    }

    setIsBulkAssigning(true);
    try {
      const response = await fetch('https://api.bumpnqweb.my.id/api/user-task-assignments/bulk-by-department', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bulkAssignment),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal bulk assign');

      alert(result.message || 'Task berhasil di-assign ke department!');
      setShowBulkAssignModal(false);
      setBulkAssignment({ department: '', task_template_ids: [] });
      fetchAssignments();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Error bulk assign');
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const handleToggleAssignmentActive = async (assignment: UserTaskAssignment) => {
    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/user-task-assignments/${assignment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !assignment.is_active }),
      });

      if (!response.ok) throw new Error('Gagal update status');

      alert(`Assignment ${!assignment.is_active ? 'diaktifkan' : 'dinonaktifkan'}!`);
      fetchAssignments();
    } catch (error) {
      alert('Error update assignment');
    }
  };

  const handleDeleteAssignment = async (id: number) => {
    if (window.confirm("Yakin ingin menghapus assignment ini?")) {
      try {
        const response = await fetch(`https://api.bumpnqweb.my.id/api/user-task-assignments/${id}`, {
          method: 'DELETE',
        });

        if (!response.ok) throw new Error('Gagal menghapus');

        alert("Assignment berhasil dihapus!");
        fetchAssignments();
      } catch (error) {
        alert("Error menghapus assignment");
      }
    }
  };

  const handleTaskCheckboxChange = (taskId: number) => {
    setBulkAssignment(prev => ({
      ...prev,
      task_template_ids: prev.task_template_ids.includes(taskId)
        ? prev.task_template_ids.filter(id => id !== taskId)
        : [...prev.task_template_ids, taskId]
    }));
  };

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({
    children,
    className = "",
  }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {children}
    </span>
  );

  const getCategoryColor = (category: string) => {
  const colors: { [key: string]: string } = {
    'Penjualan': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Pembelian': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Stok Barang': 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
    'Keuangan': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    'Pemasaran': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
    'Customer Service': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
    'Gudang': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    'Pengiriman': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    'Teknologi': 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
    'Sumber Daya Manusia': 'bg-lime-100 text-lime-800 dark:bg-lime-900 dark:text-lime-300',
    'Kebersihan & Perawatan': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Operasional': 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
    'Laporan & Dokumentasi': 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
    'Administrasi': 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300',
    'Lainnya': 'bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-300',
  };

  return (
    colors[category] ||
    'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
  );
};


  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      'Database': 'fa-database',
      'Infrastructure': 'fa-server',
      'Security': 'fa-shield-alt',
      'Development': 'fa-code',
      'Maintenance': 'fa-tools',
      'Network': 'fa-network-wired',
      'Support': 'fa-headset',
      'Documentation': 'fa-file-alt',
      'General': 'fa-tasks',
      'Testing': 'fa-vial',
      'Deployment': 'fa-rocket',
      'Monitoring': 'fa-chart-line',
      'Backup': 'fa-save',
      'Administration': 'fa-user-shield',
    };
    return icons[category] || 'fa-clipboard-list';
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const clearTaskFilters = () => {
    setSearchTaskTerm('');
    setFilterCategory('');
    setFilterStatus('');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Memuat data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen dark:bg-gray-900">
        <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mt-20">
          <div className="text-center">
            <i className="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Error Memuat Data</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchAllData}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <i className="fas fa-redo mr-2"></i>
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen dark:bg-gray-900">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <i className="fas fa-tasks text-blue-600"></i>
              Manajemen Task
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Kelola template task dan assignment untuk karyawan
            </p>
          </div>
          
          {authUser?.department && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Menampilkan:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                authUser.department.toUpperCase() === 'BUMPNQ'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                  : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
              }`}>
                <i className={`fas ${authUser.department.toUpperCase() === 'BUMPNQ' ? 'fa-globe' : 'fa-building'} mr-1`}></i>
                {authUser.department.toUpperCase() === 'BUMPNQ' ? 'Semua Departemen' : `Departemen ${authUser.department}`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('templates')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'templates'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <i className="fas fa-clipboard-list mr-2"></i>
              Task Templates ({tasks.length})
            </button>
            <button
              onClick={() => setActiveTab('assignments')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'assignments'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <i className="fas fa-user-check mr-2"></i>
              User Assignments ({assignments.length})
            </button>
          </nav>
        </div>
      </div>

      {/* ============================================ */}
      {/* TAB 1: TASK TEMPLATES */}
      {/* ============================================ */}
      {activeTab === 'templates' && (
        <>
          {/* Controls */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowCreateTaskModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
                >
                  <i className="fas fa-plus"></i>
                  Buat Task Template
                </button>

                <button
                  onClick={() => fetchTasks()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
                >
                  <i className="fas fa-sync-alt"></i>
                  Refresh
                </button>

                {(searchTaskTerm || filterCategory || filterStatus) && (
                  <button
                    onClick={clearTaskFilters}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center gap-2"
                  >
                    <i className="fas fa-times"></i>
                    Clear Filter
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 lg:ml-auto">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">Semua Category</option>
                  {TASK_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">Semua Status</option>
                  <option value="active">Aktif</option>
                  <option value="inactive">Tidak Aktif</option>
                </select>

                <div className="relative flex-1 min-w-[250px]">
                  <input
                    type="text"
                    placeholder="Cari task template..."
                    value={searchTaskTerm}
                    onChange={(e) => setSearchTaskTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                  <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <i className="fas fa-tasks text-blue-600 dark:text-blue-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Template</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{tasks.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                  <i className="fas fa-check-circle text-green-600 dark:text-green-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Aktif</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {tasks.filter(task => task.is_active).length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-red-100 dark:bg-red-900 rounded-lg">
                  <i className="fas fa-times-circle text-red-600 dark:text-red-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Tidak Aktif</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {tasks.filter(task => !task.is_active).length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <i className="fas fa-filter text-purple-600 dark:text-purple-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Hasil Filter</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{filteredTasks.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800 shadow-lg">
            <div className="max-w-full overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Task Template
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Category
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Department
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <i className="fas fa-inbox text-gray-300 dark:text-gray-600 text-5xl mb-4"></i>
                          <p className="text-gray-500 dark:text-gray-400 text-lg">
                            {searchTaskTerm || filterCategory || filterStatus 
                              ? 'Tidak ditemukan task yang sesuai' 
                              : 'Belum ada task template'}
                          </p>
                          {!searchTaskTerm && !filterCategory && !filterStatus && (
                            <button
                              onClick={() => setShowCreateTaskModal(true)}
                              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              <i className="fas fa-plus mr-2"></i>
                              Buat Task Pertama
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${getCategoryColor(task.category).replace('text-', 'bg-').replace('800', '100').replace('300', '900')}`}>
                              <i className={`fas ${getCategoryIcon(task.category)} text-lg`}></i>
                            </div>
                            <div className="flex-1">
                              <div className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                                {task.title}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                                {task.description || 'Tidak ada deskripsi'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={getCategoryColor(task.category)}>
                            <i className={`fas ${getCategoryIcon(task.category)} mr-1`}></i>
                            {task.category}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <i className={`fas ${task.department ? 'fa-building' : 'fa-globe'} text-gray-400 text-sm`}></i>
                            <span className="text-sm text-gray-900 dark:text-white">
                              {task.department || 'Semua Dept'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={task.is_active 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          }>
                            <i className={`fas ${task.is_active ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                            {task.is_active ? 'Aktif' : 'Tidak Aktif'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-2">
                            <button
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                task.is_active
                                  ? 'text-yellow-600 bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/20'
                                  : 'text-green-600 bg-green-50 hover:bg-green-100 dark:bg-green-900/20'
                              }`}
                              onClick={() => handleToggleTaskActive(task)}
                            >
                              <i className={`fas ${task.is_active ? 'fa-toggle-on' : 'fa-toggle-off'}`}></i>
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 dark:bg-blue-900/20 transition-all"
                              onClick={() => {
                                setSelectedTask(task);
                                setEditTaskData({
                                  title: task.title,
                                  description: task.description,
                                  category: task.category,
                                  department: task.department || '',
                                  is_active: task.is_active,
                                });
                                setShowEditTaskModal(true);
                              }}
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium text-purple-600 bg-purple-50 rounded-md hover:bg-purple-100 dark:bg-purple-900/20 transition-all"
                              onClick={() => {
                                setSelectedTask(task);
                                setShowTaskDetailModal(true);
                              }}
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 transition-all"
                              onClick={() => handleDeleteTask(task.id)}
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {(searchTaskTerm || filterCategory || filterStatus) && filteredTasks.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-blue-600 dark:text-blue-400">
                    <i className="fas fa-filter mr-2"></i>
                    Menampilkan {filteredTasks.length} dari {tasks.length} task
                  </div>
                  <button
                    onClick={clearTaskFilters}
                    className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 font-medium"
                  >
                    <i className="fas fa-times mr-1"></i>
                    Hapus Filter
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============================================ */}
      {/* TAB 2: USER ASSIGNMENTS */}
      {/* ============================================ */}
      {activeTab === 'assignments' && (
        <>
          {/* Controls */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowAssignModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
                >
                  <i className="fas fa-user-plus"></i>
                  Assign Task ke User
                </button>

                <button
                  onClick={() => setShowBulkAssignModal(true)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center gap-2"
                >
                  <i className="fas fa-users"></i>
                  Bulk Assign by Department
                </button>

                <button
                  onClick={() => fetchAssignments()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
                >
                  <i className="fas fa-sync-alt"></i>
                  Refresh
                </button>
              </div>

              <div className="flex flex-wrap gap-2 lg:ml-auto">
                <div className="relative flex-1 min-w-[300px]">
                  <input
                    type="text"
                    placeholder="Cari assignment..."
                    value={searchAssignmentTerm}
                    onChange={handleSearchAssignments}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                  <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <i className="fas fa-clipboard-list text-blue-600 dark:text-blue-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Assignment</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{assignments.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                  <i className="fas fa-check-circle text-green-600 dark:text-green-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Aktif</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {assignments.filter(a => a.is_active).length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-red-100 dark:bg-red-900 rounded-lg">
                  <i className="fas fa-times-circle text-red-600 dark:text-red-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Tidak Aktif</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {assignments.filter(a => !a.is_active).length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <i className="fas fa-users text-purple-600 dark:text-purple-400 text-xl"></i>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total User</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{users.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800 shadow-lg">
            <div className="max-w-full overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Karyawan
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Task
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Department
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <i className="fas fa-user-times text-gray-300 dark:text-gray-600 text-5xl mb-4"></i>
                          <p className="text-gray-500 dark:text-gray-400 text-lg">
                            {searchAssignmentTerm ? 'Tidak ditemukan assignment yang sesuai' : 'Belum ada assignment'}
                          </p>
                          {!searchAssignmentTerm && (
                            <button
                              onClick={() => setShowAssignModal(true)}
                              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              <i className="fas fa-user-plus mr-2"></i>
                              Assign Task Pertama
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAssignments.map((assignment) => (
                      <tr key={assignment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                              {getInitials(assignment.users.full_name)}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {assignment.users.full_name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {assignment.users.employee_id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                              {assignment.task_templates.title}
                            </div>
                            <Badge className={getCategoryColor(assignment.task_templates.category)}>
                              <i className={`fas ${getCategoryIcon(assignment.task_templates.category)} mr-1`}></i>
                              {assignment.task_templates.category}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {assignment.users.department}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {assignment.users.position}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={assignment.is_active 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          }>
                            <i className={`fas ${assignment.is_active ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                            {assignment.is_active ? 'Aktif' : 'Tidak Aktif'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-2">
                            <button
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                assignment.is_active
                                  ? 'text-yellow-600 bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/20'
                                  : 'text-green-600 bg-green-50 hover:bg-green-100 dark:bg-green-900/20'
                              }`}
                              onClick={() => handleToggleAssignmentActive(assignment)}
                            >
                              <i className={`fas ${assignment.is_active ? 'fa-toggle-on' : 'fa-toggle-off'}`}></i>
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 dark:bg-blue-900/20 transition-all"
                              onClick={() => {
                                setSelectedAssignment(assignment);
                                setShowAssignmentDetailModal(true);
                              }}
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 transition-all"
                              onClick={() => handleDeleteAssignment(assignment.id)}
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {searchAssignmentTerm && filteredAssignments.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-blue-600 dark:text-blue-400">
                    <i className="fas fa-search mr-2"></i>
                    Menampilkan {filteredAssignments.length} dari {assignments.length} assignment
                  </div>
                  <button
                    onClick={() => {
                      setSearchAssignmentTerm('');
                      setFilteredAssignments(assignments);
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 font-medium"
                  >
                    <i className="fas fa-times mr-1"></i>
                    Hapus Filter
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============================================ */}
      {/* MODALS */}
      {/* ============================================ */}

      {/* CREATE TASK MODAL */}
      {showCreateTaskModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-plus-circle text-blue-600"></i>
                Buat Task Template Baru
              </h2>
              <button
                onClick={() => {
                  setShowCreateTaskModal(false);
                  setNewTaskData({ title: '', description: '', category: '', department: '' });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newTaskData.title}
                  onChange={(e) => setNewTaskData({ ...newTaskData, title: e.target.value })}
                  placeholder="Contoh: Backup Database Harian"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newTaskData.description}
                  onChange={(e) => setNewTaskData({ ...newTaskData, description: e.target.value })}
                  placeholder="Deskripsi detail task..."
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newTaskData.category}
                  onChange={(e) => setNewTaskData({ ...newTaskData, category: e.target.value })}
                >
                  <option value="">Pilih Category</option>
                  {TASK_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Department
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newTaskData.department}
                  onChange={(e) => setNewTaskData({ ...newTaskData, department: e.target.value })}
                  placeholder="Kosongkan untuk semua department"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  <i className="fas fa-info-circle mr-1"></i>
                  Kosongkan jika task untuk semua department
                </p>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                onClick={() => {
                  setShowCreateTaskModal(false);
                  setNewTaskData({ title: '', description: '', category: '', department: '' });
                }}
                disabled={isCreating}
              >
                Batal
              </button>
              <button
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                onClick={handleCreateTask}
                disabled={isCreating}
              >
                {isCreating ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Membuat...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-2"></i>
                    Buat Task
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT TASK MODAL */}
      {showEditTaskModal && selectedTask && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-edit text-blue-600"></i>
                Edit Task Template
              </h2>
              <button
                onClick={() => {
                  setShowEditTaskModal(false);
                  setSelectedTask(null);
                  setEditTaskData({});
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTaskData.title || ''}
                  onChange={(e) => setEditTaskData({ ...editTaskData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTaskData.description || ''}
                  onChange={(e) => setEditTaskData({ ...editTaskData, description: e.target.value })}
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTaskData.category || ''}
                  onChange={(e) => setEditTaskData({ ...editTaskData, category: e.target.value })}
                >
                  <option value="">Pilih Category</option>
                  {TASK_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Department
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTaskData.department || ''}
                  onChange={(e) => setEditTaskData({ ...editTaskData, department: e.target.value })}
                  placeholder="Kosongkan untuk semua department"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTaskData.is_active ? 'true' : 'false'}
                  onChange={(e) => setEditTaskData({ ...editTaskData, is_active: e.target.value === 'true' })}
                >
                  <option value="true">Aktif</option>
                  <option value="false">Tidak Aktif</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowEditTaskModal(false);
                  setSelectedTask(null);
                  setEditTaskData({});
                }}
                disabled={isUpdating}
              >
                Batal
              </button>
              <button
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                onClick={handleUpdateTask}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Memperbarui...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    Perbarui
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TASK DETAIL MODAL */}
      {showTaskDetailModal && selectedTask && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-info-circle text-blue-600"></i>
                Detail Task Template
              </h2>
              <button
                onClick={() => {
                  setShowTaskDetailModal(false);
                  setSelectedTask(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                <div className="flex items-start gap-3">
                  <div className={`p-3 rounded-lg ${getCategoryColor(selectedTask.category).replace('text-', 'bg-').replace('800', '100').replace('300', '900')}`}>
                    <i className={`fas ${getCategoryIcon(selectedTask.category)} text-2xl`}></i>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      {selectedTask.title}
                    </h3>
                    <Badge className={getCategoryColor(selectedTask.category)}>
                      <i className={`fas ${getCategoryIcon(selectedTask.category)} mr-1`}></i>
                      {selectedTask.category}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">ID</p>
                  <p className="font-semibold text-gray-900 dark:text-white">#{selectedTask.id}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Status</p>
                  <Badge className={selectedTask.is_active
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                  }>
                    {selectedTask.is_active ? 'Aktif' : 'Tidak Aktif'}
                  </Badge>
                </div>
              </div>

              <div className="border-t dark:border-gray-700 pt-4">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                  Description
                </label>
                <p className="text-sm text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  {selectedTask.description || 'Tidak ada deskripsi'}
                </p>
              </div>

              <div className="border-t dark:border-gray-700 pt-4">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                  Department
                </label>
                <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <i className={`fas ${selectedTask.department ? 'fa-building' : 'fa-globe'} text-gray-400`}></i>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {selectedTask.department || 'Semua Departemen'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t dark:border-gray-700 pt-4">
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
                    Dibuat Pada
                  </label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(selectedTask.created_at).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
                    Diperbarui
                  </label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(selectedTask.updated_at).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowTaskDetailModal(false);
                  setSelectedTask(null);
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN TASK MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-user-plus text-blue-600"></i>
                Assign Task ke User
              </h2>
              <button
                onClick={() => {
                  setShowAssignModal(false);
                  setNewAssignment({ user_id: '', task_template_id: '' });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pilih Karyawan <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newAssignment.user_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, user_id: e.target.value })}
                >
                  <option value="">Pilih Karyawan</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.full_name} ({user.employee_id}) - {user.department}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pilih Task <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newAssignment.task_template_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, task_template_id: e.target.value })}
                >
                  <option value="">Pilih Task</option>
                  {tasks.filter(t => t.is_active).map(task => (
                    <option key={task.id} value={task.id}>
                      {task.title} ({task.category}) {task.department ? `- ${task.department}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowAssignModal(false);
                  setNewAssignment({ user_id: '', task_template_id: '' });
                }}
                disabled={isAssigning}
              >
                Batal
              </button>
              <button
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                onClick={handleAssign}
                disabled={isAssigning}
              >
                {isAssigning ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Assigning...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-2"></i>
                    Assign Task
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK ASSIGN MODAL */}
      {showBulkAssignModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-users text-purple-600"></i>
                Bulk Assign by Department
              </h2>
              <button
                onClick={() => {
                  setShowBulkAssignModal(false);
                  setBulkAssignment({ department: '', task_template_ids: [] });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Department <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={bulkAssignment.department}
                  onChange={(e) => setBulkAssignment({ ...bulkAssignment, department: e.target.value })}
                  placeholder="Contoh: IT, HR, Finance"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pilih Task <span className="text-red-500">*</span>
                </label>
                <div className="max-h-60 overflow-y-auto border border-gray-300 rounded-lg p-3 dark:border-gray-600">
                  {tasks.filter(t => t.is_active).length === 0 ? (
                    <p className="text-sm text-gray-500">Tidak ada task aktif</p>
                  ) : (
                    tasks.filter(t => t.is_active).map(task => (
                      <div key={task.id} className="flex items-start mb-3 last:mb-0">
                        <input
                          type="checkbox"
                          id={`bulk-task-${task.id}`}
                          checked={bulkAssignment.task_template_ids.includes(task.id)}
                          onChange={() => handleTaskCheckboxChange(task.id)}
                          className="mt-1 mr-3"
                        />
                        <label htmlFor={`bulk-task-${task.id}`} className="text-sm text-gray-900 dark:text-white flex-1 cursor-pointer">
                          <div className="font-medium">{task.title}</div>
                          <div className="text-xs text-gray-500">
                            <Badge className={getCategoryColor(task.category) + ' mt-1'}>
                              {task.category}
                            </Badge>
                          </div>
                        </label>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {bulkAssignment.task_template_ids.length} task dipilih
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowBulkAssignModal(false);
                  setBulkAssignment({ department: '', task_template_ids: [] });
                }}
                disabled={isBulkAssigning}
              >
                Batal
              </button>
              <button
                className="px-5 py-2.5 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50"
                onClick={handleBulkAssign}
                disabled={isBulkAssigning}
              >
                {isBulkAssigning ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Assigning...
                  </>
                ) : (
                  <>
                    <i className="fas fa-users mr-2"></i>
                    Bulk Assign
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNMENT DETAIL MODAL */}
      {showAssignmentDetailModal && selectedAssignment && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-info-circle text-blue-600"></i>
                Detail Assignment
              </h2>
              <button
                onClick={() => {
                  setShowAssignmentDetailModal(false);
                  setSelectedAssignment(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div className="pb-3 border-b dark:border-gray-600">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Karyawan</h3>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                    {getInitials(selectedAssignment.users.full_name)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{selectedAssignment.users.full_name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{selectedAssignment.users.employee_id}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">Department:</span> {selectedAssignment.users.department}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">Position:</span> {selectedAssignment.users.position}
                </p>
              </div>

              <div className="pb-3 border-b dark:border-gray-600">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Task</h3>
                <p className="font-medium text-gray-900 dark:text-white">{selectedAssignment.task_templates.title}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {selectedAssignment.task_templates.description || 'Tidak ada deskripsi'}
                </p>
                <div className="mt-2">
                  <Badge className={getCategoryColor(selectedAssignment.task_templates.category)}>
                    <i className={`fas ${getCategoryIcon(selectedAssignment.task_templates.category)} mr-1`}></i>
                    {selectedAssignment.task_templates.category}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">Status:</span>
                  <Badge className={selectedAssignment.is_active
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ml-2'
                    : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 ml-2'
                  }>
                    {selectedAssignment.is_active ? 'Aktif' : 'Tidak Aktif'}
                  </Badge>
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  <span className="font-medium">Assigned At:</span>{' '}
                  {new Date(selectedAssignment.assigned_at).toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowAssignmentDetailModal(false);
                  setSelectedAssignment(null);
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}