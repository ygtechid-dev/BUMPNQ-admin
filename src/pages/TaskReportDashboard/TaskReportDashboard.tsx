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
}

interface Worksheet {
  id: number;
  user_id: number;
  task_template_id: number;
  task_date: string;
  is_completed: boolean;
  completed_at: string | null;
  notes: string | null;
  completion_image: string | null;
  created_at: string;
  updated_at: string;
  users: User;
  task_templates: TaskTemplate;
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

export default function TaskReportPage() {
  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [filteredWorksheets, setFilteredWorksheets] = useState<Worksheet[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [filterUser, setFilterUser] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [selectedWorksheet, setSelectedWorksheet] = useState<Worksheet | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const { user: authUser } = useAuth() as { user: AuthUser | null };

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    incomplete: 0,
    completion_rate: 0
  });

  // Fetch data
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch worksheets
      const worksheetsResponse = await fetch('https://api.bumpnqweb.my.id/api/worksheets');
      const worksheetsData = await worksheetsResponse.json();

      // Fetch users
      const usersResponse = await fetch('https://api.bumpnqweb.my.id/api/users?limit=500');
      const usersData = await usersResponse.json();

      let filteredWorksheets = worksheetsData.worksheets || [];
      let filteredUsers = usersData.users || [];

      // Filter by department if not BUMPNQ
      if (authUser?.department && authUser.department.toUpperCase() !== 'BUMPNQ') {
        filteredWorksheets = worksheetsData.worksheets.filter(
          (ws: Worksheet) =>
            ws.users?.department?.toUpperCase() === authUser.department?.toUpperCase()
        );

        filteredUsers = usersData.users.filter(
          (user: User) => user.department?.toUpperCase() === authUser.department?.toUpperCase()
        );
      }

      setWorksheets(filteredWorksheets);
      setFilteredWorksheets(filteredWorksheets);
      setUsers(filteredUsers);
      calculateStats(filteredWorksheets);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Gagal memuat data. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: Worksheet[]) => {
    const total = data.length;
    const completed = data.filter(w => w.is_completed).length;
    const incomplete = total - completed;
    const completion_rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    setStats({ total, completed, incomplete, completion_rate });
  };

  // Apply filters
  useEffect(() => {
    let filtered = worksheets;

    if (filterUser) {
      filtered = filtered.filter(w => w.user_id === parseInt(filterUser));
    }

    if (filterDepartment) {
      filtered = filtered.filter(w => 
        w.users?.department?.toLowerCase() === filterDepartment.toLowerCase()
      );
    }

    if (filterCategory) {
      filtered = filtered.filter(w => w.task_templates.category === filterCategory);
    }

    if (filterStatus) {
      filtered = filtered.filter(w => 
        filterStatus === 'completed' ? w.is_completed : !w.is_completed
      );
    }

    if (filterStartDate) {
      filtered = filtered.filter(w => w.task_date >= filterStartDate);
    }

    if (filterEndDate) {
      filtered = filtered.filter(w => w.task_date <= filterEndDate);
    }

    if (searchTerm) {
      filtered = filtered.filter(w =>
        w.users.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        w.users.employee_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        w.task_templates.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        w.task_templates.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredWorksheets(filtered);
    calculateStats(filtered);
  }, [filterUser, filterDepartment, filterCategory, filterStatus, filterStartDate, filterEndDate, searchTerm, worksheets]);

  const clearFilters = () => {
    setFilterUser("");
    setFilterDepartment("");
    setFilterCategory("");
    setFilterStatus("");
    setFilterStartDate("");
    setFilterEndDate("");
    setSearchTerm("");
  };

  const exportToExcel = () => {
    const data = filteredWorksheets.map(w => ({
      'Tanggal': w.task_date,
      'Nama Karyawan': w.users.full_name,
      'ID Karyawan': w.users.employee_id,
      'Department': w.users.department,
      'Posisi': w.users.position,
      'Task': w.task_templates.title,
      'Kategori': w.task_templates.category,
      'Status': w.is_completed ? 'Selesai' : 'Belum Selesai',
      'Diselesaikan Pada': w.completed_at ? new Date(w.completed_at).toLocaleString('id-ID') : '-',
      'Catatan': w.notes || '-'
    }));

    // Simple CSV export
    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `task-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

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
    return colors[category] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
  };

  const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {children}
    </span>
  );

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Get unique departments
  const departments = [...new Set(worksheets.map(w => w.users.department))].filter(Boolean);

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
              <i className="fas fa-chart-bar text-blue-600"></i>
              Laporan Task Checklist
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Pantau dan analisa performa penyelesaian task karyawan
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <i className="fas fa-clipboard-list text-blue-600 dark:text-blue-400 text-xl"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Task</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <i className="fas fa-check-circle text-green-600 dark:text-green-400 text-xl"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Selesai</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completed}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center">
            <div className="p-3 bg-red-100 dark:bg-red-900 rounded-lg">
              <i className="fas fa-times-circle text-red-600 dark:text-red-400 text-xl"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Belum Selesai</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.incomplete}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <i className="fas fa-percentage text-purple-600 dark:text-purple-400 text-xl"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Tingkat Selesai</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completion_rate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <i className="fas fa-filter text-blue-600"></i>
            Filter & Pencarian
          </h3>
          <div className="flex gap-2">
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center gap-2"
            >
              <i className="fas fa-times"></i>
              Clear Filter
            </button>
            <button
              onClick={exportToExcel}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2"
            >
              <i className="fas fa-file-excel"></i>
              Export Excel
            </button>
            <button
              onClick={fetchAllData}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
            >
              <i className="fas fa-sync-alt"></i>
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Pencarian
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Cari nama, ID, task..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>
          </div>

          {/* User Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Karyawan
            </label>
            <select
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Semua Karyawan</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.full_name} ({user.employee_id})
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Department
            </label>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Semua Department</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Kategori Task
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Semua Kategori</option>
              {TASK_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Semua Status</option>
              <option value="completed">Selesai</option>
              <option value="incomplete">Belum Selesai</option>
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Tanggal Mulai
            </label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Tanggal Akhir
            </label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        {/* Active Filters Display */}
        {(filterUser || filterDepartment || filterCategory || filterStatus || filterStartDate || filterEndDate || searchTerm) && (
          <div className="mt-4 pt-4 border-t dark:border-gray-700">
            <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400">
              <i className="fas fa-info-circle"></i>
              <span>
                Menampilkan {filteredWorksheets.length} dari {worksheets.length} data
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800 shadow-lg">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                  Tanggal
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                  Karyawan
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                  Task
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">
                  Kategori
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
              {filteredWorksheets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <i className="fas fa-inbox text-gray-300 dark:text-gray-600 text-5xl mb-4"></i>
                      <p className="text-gray-500 dark:text-gray-400 text-lg">
                        Tidak ada data yang sesuai dengan filter
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredWorksheets.map((worksheet) => (
                  <tr key={worksheet.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <i className="fas fa-calendar text-gray-400"></i>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {new Date(worksheet.task_date).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                          {getInitials(worksheet.users.full_name)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {worksheet.users.full_name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {worksheet.users.employee_id} • {worksheet.users.department}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                        {worksheet.task_templates.title}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                        {worksheet.task_templates.description || 'Tidak ada deskripsi'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={getCategoryColor(worksheet.task_templates.category)}>
                        {worksheet.task_templates.category}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={worksheet.is_completed
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                      }>
                        <i className={`fas ${worksheet.is_completed ? 'fa-check-circle' : 'fa-clock'} mr-1`}></i>
                        {worksheet.is_completed ? 'Selesai' : 'Belum Selesai'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 dark:bg-blue-900/20 transition-all"
                        onClick={() => {
                          setSelectedWorksheet(worksheet);
                          setShowDetailModal(true);
                        }}
                      >
                        <i className="fas fa-eye mr-1"></i>
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredWorksheets.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <i className="fas fa-info-circle mr-2"></i>
                Menampilkan {filteredWorksheets.length} data
              </div>
              <div className="text-sm font-medium text-gray-900 dark:text-white">
                Tingkat Penyelesaian: {stats.completion_rate}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedWorksheet && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fas fa-info-circle text-blue-600"></i>
                Detail Worksheet
              </h2>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedWorksheet(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="space-y-6">
              {/* Karyawan Info */}
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Informasi Karyawan
                </h3>
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                    {getInitials(selectedWorksheet.users.full_name)}
                  </div>
                  <div className="flex-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Nama Lengkap</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {selectedWorksheet.users.full_name}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">ID Karyawan</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {selectedWorksheet.users.employee_id}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Department</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {selectedWorksheet.users.department}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Posisi</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {selectedWorksheet.users.position}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Task Info */}
              <div className="border-t dark:border-gray-700 pt-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Detail Task
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Judul Task</p>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedWorksheet.task_templates.title}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Deskripsi</p>
                    <p className="text-sm text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                      {selectedWorksheet.task_templates.description || 'Tidak ada deskripsi'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Kategori</p>
                      <Badge className={getCategoryColor(selectedWorksheet.task_templates.category)}>
                        {selectedWorksheet.task_templates.category}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Department</p>
                      <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                        {selectedWorksheet.task_templates.department || 'Semua Dept'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Timeline */}
              <div className="border-t dark:border-gray-700 pt-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Status & Timeline
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Tanggal Task</p>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {new Date(selectedWorksheet.task_date).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Status</p>
                    <Badge className={selectedWorksheet.is_completed
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                    }>
                      <i className={`fas ${selectedWorksheet.is_completed ? 'fa-check-circle' : 'fa-clock'} mr-1`}></i>
                      {selectedWorksheet.is_completed ? 'Selesai' : 'Belum Selesai'}
                    </Badge>
                  </div>
                </div>

                {selectedWorksheet.is_completed && selectedWorksheet.completed_at && (
                  <div className="mt-3 bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-700">
                    <div className="flex items-center gap-2">
                      <i className="fas fa-check-circle text-green-600 dark:text-green-400"></i>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Diselesaikan pada</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {new Date(selectedWorksheet.completed_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              {selectedWorksheet.notes && (
                <div className="border-t dark:border-gray-700 pt-4">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Catatan
                  </h3>
                  <p className="text-sm text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    {selectedWorksheet.notes}
                  </p>
                </div>
              )}

              {/* Completion Image */}
              {selectedWorksheet.completion_image && (
                <div className="border-t dark:border-gray-700 pt-4">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Foto Bukti Penyelesaian
                  </h3>
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-2">
                    <img
                      src={'https://api.bumpnqweb.my.id/' + selectedWorksheet.completion_image}
                      alt="Completion proof"
                      className="w-full h-auto rounded-lg"
                      onError={(e) => {
                        e.currentTarget.src = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQuEFX5Qw_kv5XOIrtGkSwmqpydK7lCOu4j7g&s';
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="border-t dark:border-gray-700 pt-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Informasi Sistem
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Worksheet ID</p>
                    <p className="font-mono text-gray-900 dark:text-white">#{selectedWorksheet.id}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Task Template ID</p>
                    <p className="font-mono text-gray-900 dark:text-white">#{selectedWorksheet.task_template_id}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Dibuat pada</p>
                    <p className="text-gray-900 dark:text-white">
                      {new Date(selectedWorksheet.created_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Terakhir diupdate</p>
                    <p className="text-gray-900 dark:text-white">
                      {new Date(selectedWorksheet.updated_at).toLocaleString('id-ID', {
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
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t dark:border-gray-700">
              <button
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedWorksheet(null);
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