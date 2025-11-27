import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

interface User {
  id: number;
  email: string;
  full_name: string;
  employee_id: string;
  phone: string;
  department: string;
  position: string;
  hire_date: string;
  is_active: boolean;
  created_at: string;
  bank_account?: string;
  no_rekening?: string;
  nik?: string;
  resign_note?: string;
}

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  department?: string;
}


interface ApiResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

interface NewEmployeeData {
  email: string;
  password: string;
  full_name: string;
  employee_id: string;
  phone: string;
  department: string;
  position: string;
  hire_date: string;
  bank_account: string;
  no_rekening: string;
  nik: string;
}

interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function UserManagementTable() {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newData, setNewData] = useState<Partial<User>>({});
  const [newEmployeeData, setNewEmployeeData] = useState<NewEmployeeData>({
    email: '',
    password: '',
    full_name: '',
    employee_id: '',
    phone: '',
    department: '',
    position: '',
    hire_date: '',
    bank_account: '',
    no_rekening: '',
    nik: '',
  });
  const [passwordData, setPasswordData] = useState<PasswordChangeData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

 const { user: authUser } = useAuth() as { user: AuthUser | null };

  // Fetch users from API with pagination
  const fetchUsers = async (page = 1, limit = itemsPerPage) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`https://api.bumpnqweb.my.id/api/users?page=${page}&limit=${limit}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: ApiResponse = await response.json();
      
      // ✅ FILTER BERDASARKAN DEPARTMENT
      let filteredData = data.users;
      
      if (authUser?.department) {
        console.log('🔍 Current user department:', authUser.department);
        
        // Jika department BUMPNQ, tampilkan semua data
        if (authUser.department.toUpperCase() === 'BUMPNQ') {
          console.log('✅ Department BUMPNQ - Showing all users');
          filteredData = data.users;
        } else {
          // Jika bukan BUMPNQ, filter hanya yang department-nya sama
          console.log('🔒 Filtering by department:', authUser.department);
          filteredData = data.users.filter(
            user => user.department?.toUpperCase() === authUser.department?.toUpperCase()
          );
          console.log(`✅ Filtered ${filteredData.length} users from ${data.users.length} total`);
        }
      }
      
      setUsers(filteredData);
      setFilteredUsers(filteredData);
      setTotalItems(filteredData.length);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Gagal memuat data pengguna. Silakan periksa koneksi dan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1, itemsPerPage);
  }, [itemsPerPage]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    
    const filtered = users.filter(user =>
      user.full_name.toLowerCase().includes(term) ||
      user.phone.includes(term) ||
      user.email.toLowerCase().includes(term) ||
      user.employee_id.toLowerCase().includes(term) ||
      user.department.toLowerCase().includes(term) ||
      (user.nik && user.nik.includes(term)) ||
      (user.no_rekening && user.no_rekening.includes(term))
    );
    setFilteredUsers(filtered);
    setCurrentPage(1); // Reset to first page when searching
  };

  // Pagination calculations
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, totalItems);

  // Handle page change
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      fetchUsers(page, itemsPerPage);
    }
  };

  // Handle items per page change
  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push('...');
        pageNumbers.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pageNumbers.push(1);
        pageNumbers.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pageNumbers.push(i);
        }
      } else {
        pageNumbers.push(1);
        pageNumbers.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push('...');
        pageNumbers.push(totalPages);
      }
    }
    
    return pageNumbers;
  };

  const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  // Export to CSV function
  const exportToCSV = () => {
    setIsExporting(true);
    
    try {
      const headers = [
        'ID',
        'ID Karyawan',
        'Nama Lengkap',
        'Email',
        'Nomor Telepon',
        'Departemen',
        'Posisi',
        'Tanggal Masuk',
        'Status',
        'Bank',
        'No Rekening',
        'NIK',
        'Dibuat Pada',
        'Tanggal Export'
      ];

      const csvData = filteredUsers.map(user => [
        user.id || '',
        user.employee_id || '',
        user.full_name || '',
        user.email || '',
        user.phone || '',
        user.department || '',
        user.position || '',
        user.hire_date || '',
        user.is_active ? 'Aktif' : 'Tidak Aktif',
        user.bank_account || '',
        user.no_rekening || '',
        user.nik || '',
        new Date(user.created_at).toLocaleDateString('id-ID'),
        new Date().toLocaleDateString('id-ID')
      ]);

      const csvContent = [headers, ...csvData]
        .map(row => row.map(field => {
          const stringField = String(field);
          if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
            return '"' + stringField.replace(/"/g, '""') + '"';
          }
          return stringField;
        }).join(','))
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        const now = new Date();
        const timestamp = now.toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `data_karyawan_${timestamp}.csv`;
        
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        alert(`Data berhasil diekspor! ${filteredUsers.length} karyawan diekspor ke ${filename}`);
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Error saat mengekspor data. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportFilteredData = () => {
    if (filteredUsers.length === 0) {
      alert('Tidak ada data untuk diekspor. Silakan sesuaikan kriteria pencarian.');
      return;
    }
    
    if (searchTerm && filteredUsers.length !== users.length) {
      if (window.confirm(`Ekspor ${filteredUsers.length} karyawan yang difilter daripada semua ${users.length} karyawan?`)) {
        exportToCSV();
      }
    } else {
      exportToCSV();
    }
  };

  // Register new employee
  const handleRegister = async () => {
    // Validate required fields
    if (!newEmployeeData.email || !newEmployeeData.password || !newEmployeeData.full_name || 
        !newEmployeeData.employee_id || !newEmployeeData.phone || !newEmployeeData.department || 
        !newEmployeeData.position || !newEmployeeData.hire_date || !newEmployeeData.nik) {
      alert('Silakan isi semua field yang wajib diisi.');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmployeeData.email)) {
      alert('Silakan masukkan alamat email yang valid.');
      return;
    }

    // Validate password length
    if (newEmployeeData.password.length < 6) {
      alert('Password minimal 6 karakter.');
      return;
    }

    // Validate NIK (should be 16 digits)
    if (newEmployeeData.nik.length !== 16 || !/^\d+$/.test(newEmployeeData.nik)) {
      alert('NIK harus 16 digit angka.');
      return;
    }

    setIsRegistering(true);

    try {
      const response = await fetch('https://api.bumpnqweb.my.id/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newEmployeeData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mendaftarkan karyawan');
      }

      alert('Karyawan berhasil didaftarkan!');
      setShowRegisterModal(false);
      setNewEmployeeData({
        email: '',
        password: '',
        full_name: '',
        employee_id: '',
        phone: '',
        department: '',
        position: '',
        hire_date: '',
        bank_account: '',
        no_rekening: '',
        nik: ''
      });
      fetchUsers(currentPage, itemsPerPage); // Refresh the data
    } catch (error) {
      console.error('Error registering employee:', error);
      alert(error instanceof Error ? error.message : 'Error mendaftarkan karyawan. Silakan coba lagi.');
    } finally {
      setIsRegistering(false);
    }
  };

  // Change password function
  const handlePasswordChange = async () => {
    if (!selectedUser) return;

    // Validate password fields
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      alert('Silakan isi semua field password.');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('Password baru dan konfirmasi password tidak sama.');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('Password baru minimal 6 karakter.');
      return;
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      alert('Password baru harus berbeda dari password saat ini.');
      return;
    }

    setIsChangingPassword(true);

    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/users/${selectedUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password: passwordData.newPassword
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mengubah password');
      }

      alert('Password berhasil diubah!');
      setShowPasswordModal(false);
      setSelectedUser(null);
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      console.error('Error changing password:', error);
      alert(error instanceof Error ? error.message : 'Error mengubah password. Silakan coba lagi.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Yakin ingin menghapus karyawan ini?")) {
      try {
        const response = await fetch(`https://api.bumpnqweb.my.id/api/users/${id}`, {
          method: 'DELETE',
        });
        
        if (!response.ok) {
          throw new Error('Gagal menghapus karyawan');
        }
        
        alert("Karyawan berhasil dihapus!");
        fetchUsers(currentPage, itemsPerPage); // Refresh data
      } catch (error) {
        console.error("Error deleting employee:", error);
        alert("Error menghapus karyawan. Silakan coba lagi.");
      }
    }
  };

  const handleResign = async (id: number) => {
  if (window.confirm("Yakin ingin meresign karyawan ini?")) {
    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/users/${id}/resign`, {
        method: 'PUT',
      });

      if (!response.ok) {
        throw new Error('Gagal meresign karyawan');
      }

      alert("Karyawan berhasil diresign!");
      fetchUsers(currentPage, itemsPerPage); // refresh data
    } catch (error) {
      console.error("Error resign employee:", error);
      alert("Error meresign karyawan. Silakan coba lagi.");
    }
  }
};


  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setNewData({ 
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      department: user.department,
      position: user.position,
      hire_date: user.hire_date,
      is_active: user.is_active,
      bank_account: user.bank_account || '',
      no_rekening: user.no_rekening || '',
      nik: user.nik || ''
    });
    setShowEditModal(true);
  };

  
  const handlePasswordModal = (user: User) => {
    setSelectedUser(user);
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setShowPasswordModal(true);
  };

  const handleUpdate = async () => {
    if (selectedUser) {
      try {
        // Validate NIK if provided
        if (newData.nik && (newData.nik.length !== 16 || !/^\d+$/.test(newData.nik))) {
          alert('NIK harus 16 digit angka.');
          return;
        }

        const response = await fetch(`https://api.bumpnqweb.my.id/api/users/${selectedUser.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newData),
        });

        if (!response.ok) {
          throw new Error('Gagal memperbarui karyawan');
        }

        alert("Karyawan berhasil diperbarui!");
        setShowEditModal(false);
        setSelectedUser(null);
        setNewData({});
        fetchUsers(currentPage, itemsPerPage); // Refresh data
      } catch (error) {
        console.error("Error updating employee:", error);
        alert("Error memperbarui karyawan. Silakan coba lagi.");
      }
    }
  };

  const handleDetail = (user: User) => {
    setSelectedUser(user);
    setShowDetailModal(true);
  };

  const getStatusBadgeColor = (isActive: boolean) => {
    return isActive
      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
  };
const Badge: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({
  children,
  className = "",
  title = ""
}) => (
  <span 
    title={title} 
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}
  >
    {children}
  </span>
);


  const getUserStatus = (user: User & { resign_note?: string }) => {
  if (user.is_active == false && user.resign_note !== "") {
    return {
      label: 'Resign',
      className:
        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    };
  }

  return user.is_active
    ? {
        label: 'Aktif',
        className:
          'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      }
    : {
        label: 'Tidak Aktif',
        className:
          'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
      };
};



  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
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
  onClick={() => fetchUsers()}
  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
>
  Coba Lagi
</button>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen dark:bg-gray-900">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Manajemen Karyawan
          </h1>
          {/* ✅ DEPARTMENT INFO BADGE */}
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
        <p className="text-gray-600 dark:text-gray-400">
          Kelola data karyawan dan informasi mereka
        </p>
      </div>

      {/* Controls Section */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <button
          onClick={() => setShowRegisterModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
        >
          <i className="fas fa-user-plus"></i>
          Daftar Karyawan
        </button>

        <button
          onClick={exportFilteredData}
          disabled={isExporting || users.length === 0}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isExporting ? (
            <>
              <i className="fas fa-spinner fa-spin"></i>
              Mengekspor...
            </>
          ) : (
            <>
              <i className="fas fa-download"></i>
              Ekspor CSV
            </>
          )}
        </button>

        <button
          onClick={() => fetchUsers(currentPage, itemsPerPage)}
          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
        >
          <i className="fas fa-sync-alt"></i>
          Refresh
        </button>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">Tampilkan:</span>
          <select
            value={itemsPerPage}
            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={500}>500</option>

          </select>
          <span className="text-sm text-gray-600 dark:text-gray-400">per halaman</span>
        </div>

        <input
          type="text"
          placeholder="Cari berdasarkan nama, telepon, email, ID karyawan, departemen, NIK..."
          value={searchTerm}
          onChange={handleSearch}
          className="flex-1 max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"
        />
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <i className="fas fa-users text-blue-600 dark:text-blue-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Karyawan</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{totalItems}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <i className="fas fa-user-check text-green-600 dark:text-green-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Karyawan Aktif</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {users.filter(user => user.is_active).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
              <i className="fas fa-user-times text-red-600 dark:text-red-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Karyawan Tidak Aktif</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {users.filter(user => !user.is_active).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <i className="fas fa-eye text-purple-600 dark:text-purple-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Halaman Ini</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {startIndex}-{endIndex}
              </p>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Karyawan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Kontak
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Departemen
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    {searchTerm ? 'Tidak ditemukan karyawan yang sesuai dengan pencarian' : 'Tidak ada karyawan ditemukan'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                          {getInitials(user.full_name)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {user.full_name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {user.employee_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm text-gray-900 dark:text-white">
                          {user.phone}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {user.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {user.department}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {user.position}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                {(() => {
  const status = getUserStatus(user);
  return <Badge className={status.className}>{status.label}</Badge>;
})()}

                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        <button
                          className="px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40 transition-colors"
                          onClick={() => handleEdit(user)}
                        >
                          Edit
                        </button>
                        <button
                          className="px-3 py-1 text-xs font-medium text-purple-600 bg-purple-50 rounded-md hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:hover:bg-purple-900/40 transition-colors"
                          onClick={() => handlePasswordModal(user)}
                        >
                          Password
                        </button>
                        <button
                          className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors"
                          onClick={() => handleDetail(user)}
                        >
                          Detail
                        </button>
                        <button
                          className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                          onClick={() => handleDelete(user.id)}
                        >
                          Hapus
                        </button>
                        <button
  className="px-3 py-1 text-xs font-medium text-yellow-600 bg-yellow-50 rounded-md hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400 dark:hover:bg-yellow-900/40 transition-colors"
  onClick={() => handleResign(user.id)}
>
  Resign
</button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!searchTerm && totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-600">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Menampilkan {startIndex} - {endIndex} dari {totalItems} karyawan
              </div>
              
              <div className="flex items-center gap-2">
                {/* Previous Button */}
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>

                {/* Page Numbers */}
                <div className="flex">
                  {getPageNumbers().map((pageNumber, index) => (
                    <div key={index}>
                      {pageNumber === '...' ? (
                        <span className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border-t border-b border-gray-300 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400">
                          ...
                        </span>
                      ) : (
                        <button
                          onClick={() => handlePageChange(pageNumber as number)}
                          className={`px-3 py-2 text-sm font-medium border-t border-b border-gray-300 hover:bg-gray-50 hover:text-gray-700 dark:border-gray-600 dark:hover:bg-gray-700 dark:hover:text-white ${
                            currentPage === pageNumber
                              ? 'bg-blue-50 text-blue-600 border-blue-500 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-600'
                              : 'bg-white text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Next Button */}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search Results Info */}
        {searchTerm && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
            <div className="flex items-center justify-between">
              <div className="text-sm text-blue-600 dark:text-blue-400">
                <i className="fas fa-search mr-2"></i>
                Menampilkan {filteredUsers.length} hasil pencarian untuk "{searchTerm}"
              </div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilteredUsers(users);
                }}
                className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                <i className="fas fa-times mr-1"></i>
                Hapus Pencarian
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Register Employee Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96 max-h-[80vh] overflow-y-auto dark:bg-gray-800 mt-16 mb-8">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Daftar Karyawan Baru</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.full_name}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, full_name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  ID Karyawan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.employee_id}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, employee_id: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  NIK <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.nik}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, nik: e.target.value })}
                  placeholder="16 digit nomor NIK"
                  maxLength={16}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.email}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.password}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nomor Telepon <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.phone}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, phone: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Departemen <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.department}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, department: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Posisi <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.position}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, position: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal Masuk <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.hire_date}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, hire_date: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Bank
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.bank_account}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, bank_account: e.target.value })}
                  placeholder="Nama bank"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nomor Rekening
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newEmployeeData.no_rekening}
                  onChange={(e) => setNewEmployeeData({ ...newEmployeeData, no_rekening: e.target.value })}
                  placeholder="Nomor rekening bank"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => {
                  setShowRegisterModal(false);
                  setNewEmployeeData({
                    email: '',
                    password: '',
                    full_name: '',
                    employee_id: '',
                    phone: '',
                    department: '',
                    position: '',
                    hire_date: '',
                    bank_account: '',
                    no_rekening: '',
                    nik: ''
                  });
                }}
                disabled={isRegistering}
              >
                Batal
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleRegister}
                disabled={isRegistering}
              >
                {isRegistering ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Mendaftar...
                  </>
                ) : (
                  'Daftar Karyawan'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96 max-h-[80vh] overflow-y-auto dark:bg-gray-800 mt-16 mb-8">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Edit Karyawan</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.full_name || ''}
                  onChange={(e) => setNewData({ ...newData, full_name: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.email || ''}
                  onChange={(e) => setNewData({ ...newData, email: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nomor Telepon
                </label>
                <input
                  type="tel"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.phone || ''}
                  onChange={(e) => setNewData({ ...newData, phone: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  NIK
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.nik || ''}
                  onChange={(e) => setNewData({ ...newData, nik: e.target.value })}
                  placeholder="16 digit nomor NIK"
                  maxLength={16}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Departemen
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.department || ''}
                  onChange={(e) => setNewData({ ...newData, department: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Posisi
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.position || ''}
                  onChange={(e) => setNewData({ ...newData, position: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tanggal Masuk
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.hire_date || ''}
                  onChange={(e) => setNewData({ ...newData, hire_date: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Bank
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.bank_account || ''}
                  onChange={(e) => setNewData({ ...newData, bank_account: e.target.value })}
                  placeholder="Nama bank"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nomor Rekening
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.no_rekening || ''}
                  onChange={(e) => setNewData({ ...newData, no_rekening: e.target.value })}
                  placeholder="Nomor rekening bank"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newData.is_active ? 'true' : 'false'}
                  onChange={(e) => setNewData({ ...newData, is_active: e.target.value === 'true' })}
                >
                  <option value="true">Aktif</option>
                  <option value="false">Tidak Aktif</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => setShowEditModal(false)}
              >
                Batal
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                onClick={handleUpdate}
              >
                Perbarui
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordModal && selectedUser && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96 max-h-[80vh] overflow-y-auto dark:bg-gray-800 mt-16 mb-8">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Ubah Password</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Mengubah password untuk: <strong>{selectedUser.full_name}</strong>
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password Saat Ini <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.current ? "text" : "password"}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    placeholder="Masukkan password saat ini"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => togglePasswordVisibility('current')}
                  >
                    <i className={`fas ${showPasswords.current ? 'fa-eye-slash' : 'fa-eye'} text-gray-400`}></i>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? "text" : "password"}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    placeholder="Masukkan password baru"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => togglePasswordVisibility('new')}
                  >
                    <i className={`fas ${showPasswords.new ? 'fa-eye-slash' : 'fa-eye'} text-gray-400`}></i>
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Minimal 6 karakter</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Konfirmasi Password Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? "text" : "password"}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    placeholder="Konfirmasi password baru"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => togglePasswordVisibility('confirm')}
                  >
                    <i className={`fas ${showPasswords.confirm ? 'fa-eye-slash' : 'fa-eye'} text-gray-400`}></i>
                  </button>
                </div>
              </div>

              {/* Password Strength Indicator */}
              {passwordData.newPassword.length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Kekuatan Password:
                  </label>
                  <div className="flex gap-1">
                    <div className={`h-2 flex-1 rounded ${passwordData.newPassword.length >= 6 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    <div className={`h-2 flex-1 rounded ${passwordData.newPassword.length >= 8 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    <div className={`h-2 flex-1 rounded ${passwordData.newPassword.length >= 10 && /[A-Z]/.test(passwordData.newPassword) ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    <div className={`h-2 flex-1 rounded ${passwordData.newPassword.length >= 10 && /[A-Z]/.test(passwordData.newPassword) && /[0-9]/.test(passwordData.newPassword) ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => {
                  setShowPasswordModal(false);
                  setSelectedUser(null);
                  setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                  });
                }}
                disabled={isChangingPassword}
              >
                Batal
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handlePasswordChange}
                disabled={isChangingPassword}
              >
                {isChangingPassword ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Mengubah...
                  </>
                ) : (
                  'Ubah Password'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedUser && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96 max-h-[80vh] overflow-y-auto dark:bg-gray-800 mt-16 mb-8">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Detail Karyawan</h2>
            
            <div className="space-y-3">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {getInitials(selectedUser.full_name)}
                </div>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">ID:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.id}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">ID Karyawan:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.employee_id}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Nama Lengkap:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.full_name}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Email:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.email}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Telepon:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.phone}</span>
              </div>

              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">NIK:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.nik || '-'}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Departemen:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.department}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Posisi:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.position}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Tanggal Masuk:</span>
                <span className="ml-2 text-gray-900 dark:text-white">
                  {new Date(selectedUser.hire_date).toLocaleDateString('id-ID')}
                </span>
              </div>

              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Bank:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.bank_account || '-'}</span>
              </div>

              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">No Rekening:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedUser.no_rekening || '-'}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Status:</span>
                <span className="ml-2">
                {(() => {
  const status = getUserStatus(selectedUser);
  return (
    <Badge className={status.className} title={selectedUser.resign_note || ''}>
      {status.label}
    </Badge>
  );
})()}

                </span>
              </div>

              <div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Dibuat Pada:</span>
                <span className="ml-2 text-gray-900 dark:text-white">
                  {new Date(selectedUser.created_at).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
            
            <div className="flex justify-end mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => setShowDetailModal(false)}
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