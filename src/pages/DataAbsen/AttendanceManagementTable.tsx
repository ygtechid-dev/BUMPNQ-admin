
import React, { useEffect, useState } from "react";
import * as XLSX from 'xlsx';

interface AttendanceAction {
  time: string | null;
  status: string;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  image?: string | null;
}

interface AttendanceRecord {
  id: number;
  date: string;
  notes: string;
  user: {
    full_name: string;
    employee_id: string;
  };
  check_in: AttendanceAction;
  check_out: AttendanceAction;
  break_in: AttendanceAction;
  break_out: AttendanceAction;
}

interface ApiResponse {
  attendance: AttendanceRecord[];
}

export default function AttendanceManagementTable() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [filteredAttendance, setFilteredAttendance] = useState<AttendanceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMapData, setSelectedMapData] = useState<{latitude: number, longitude: number, title: string} | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  // Fetch attendance data from API
  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('https://api.bumpnqweb.my.id/api/attendance/all');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: ApiResponse = await response.json();
      setAttendance(data.attendance);
      setFilteredAttendance(data.attendance);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      setError('Failed to fetch attendance data. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    applyFilters(term, startDate, endDate);
  };

  const handleDateRangeFilter = (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);
    applyFilters(searchTerm, start, end);
  };

  const applyFilters = (searchTerm: string, startDate: string, endDate: string) => {
    let filtered = attendance.filter(record =>
      record.user.full_name.toLowerCase().includes(searchTerm) ||
      record.user.employee_id.toLowerCase().includes(searchTerm) ||
      record.notes.toLowerCase().includes(searchTerm)
    );

    // Apply date range filter
    if (startDate && endDate) {
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        return recordDate >= start && recordDate <= end;
      });
    } else if (startDate) {
      filtered = filtered.filter(record => new Date(record.date) >= new Date(startDate));
    } else if (endDate) {
      filtered = filtered.filter(record => new Date(record.date) <= new Date(endDate));
    }
    
    setFilteredAttendance(filtered);
  };

  const handleDetail = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setShowDetailModal(true);
  };

  const handleShowMap = (record: AttendanceRecord, type: 'check_in' | 'check_out') => {
    const actionData = record[type];
    if (actionData.latitude && actionData.longitude) {
      setSelectedRecord(record);
      setSelectedMapData({
        latitude: actionData.latitude,
        longitude: actionData.longitude,
        title: `${record.user.full_name} - ${type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} Location`
      });
      setShowMapModal(true);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/attendance/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete record");
      }

      const result = await response.json();
      console.log("✅ Deleted:", result);
      fetchAttendance();
    } catch (err) {
      console.error("❌ Error deleting record:", err);
      alert("Failed to delete record");
    }
  };

  const handleApproveReject = async (id: number, type: 'check_in' | 'check_out' | 'break_in' | 'break_out', status: 'Approved' | 'Rejected') => {
    try {
      const response = await fetch(`https://api.bumpnqweb.my.id/api/attendance/${id}/approve`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type, status }),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${status.toLowerCase()} ${type.replace('_', ' ')}`);
      }

      const result = await response.json();
      console.log(`✅ ${status}:`, result);
      fetchAttendance();
    } catch (err) {
      console.error(`❌ Error ${status.toLowerCase()}ing ${type.replace('_', ' ')}:`, err);
      alert(`Failed to ${status.toLowerCase()} ${type.replace('_', ' ')}`);
    }
  };

  const exportToExcel = () => {
    setExportLoading(true);
    
    try {
      // Prepare data for export
      const exportData = filteredAttendance.map(record => ({
        'Employee ID': record.user.employee_id,
        'Employee Name': record.user.full_name,
        'Date': formatDate(record.date),
        'Check In Time': formatTime(record.check_in.time),
        'Check In Status': record.check_in.status,
        'Check In Location': record.check_in.location || '-',
        'Check Out Time': formatTime(record.check_out.time),
        'Check Out Status': record.check_out.time ? record.check_out.status : '-',
        'Check Out Location': record.check_out.location || '-',
        'Break In Time': formatTime(record.break_in.time),
        'Break In Status': record.break_in.time ? record.break_in.status : '-',
        'Break Out Time': formatTime(record.break_out.time),
        'Break Out Status': record.break_out.time ? record.break_out.status : '-',
        'Working Hours': calculateWorkingHours(record.check_in.time, record.check_out.time),
        'Overall Status': getOverallStatus(record).text,
        'Notes': record.notes || '-'
      }));

      // Create summary data
      const totalRecords = filteredAttendance.length;
      const completeRecords = filteredAttendance.filter(record => record.check_out.time).length;
      const pendingRecords = filteredAttendance.filter(record => 
        [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
          .some(status => status === 'Pending')
      ).length;
      const rejectedRecords = filteredAttendance.filter(record => 
        [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
          .some(status => status === 'Rejected')
      ).length;

      const summaryData = [
        { Metric: 'Total Records', Value: totalRecords },
        { Metric: 'Complete Records', Value: completeRecords },
        { Metric: 'Pending Review', Value: pendingRecords },
        { Metric: 'Rejected Records', Value: rejectedRecords },
        { Metric: 'Completion Rate', Value: `${totalRecords > 0 ? ((completeRecords / totalRecords) * 100).toFixed(1) : 0}%` }
      ];

      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Add attendance data sheet
      const ws1 = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(wb, ws1, "Attendance Data");
      
      // Add summary sheet
      const ws2 = XLSX.utils.json_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(wb, ws2, "Summary");

      // Generate filename
      const now = new Date();
      const dateRange = startDate && endDate 
        ? `${startDate}_to_${endDate}`
        : startDate 
        ? `from_${startDate}`
        : endDate 
        ? `until_${endDate}`
        : `all_data`;
      
      const filename = `attendance_report_${dateRange}_${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}.xlsx`;
      
      // Save file
      XLSX.writeFile(wb, filename);
      
      alert(`Report exported successfully as ${filename}`);
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      alert('Failed to export report. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const exportMonthlyReport = (year: number, month: number) => {
    setExportLoading(true);
    
    try {
      // Filter data for specific month
      const monthlyData = attendance.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate.getFullYear() === year && recordDate.getMonth() === month - 1;
      });

      if (monthlyData.length === 0) {
        alert(`No data found for ${month}/${year}`);
        setExportLoading(false);
        return;
      }

      // Group by employee
      const employeeData = monthlyData.reduce((acc, record) => {
        const key = record.user.employee_id;
        if (!acc[key]) {
          acc[key] = {
            employee_id: record.user.employee_id,
            full_name: record.user.full_name,
            records: []
          };
        }
        acc[key].records.push(record);
        return acc;
      }, {} as any);

      // Create detailed report
      const detailedData: any[] = [];
      
      Object.values(employeeData).forEach((emp: any) => {
        emp.records.forEach((record: AttendanceRecord) => {
          detailedData.push({
            'Employee ID': record.user.employee_id,
            'Employee Name': record.user.full_name,
            'Date': formatDate(record.date),
            'Check In': formatTime(record.check_in.time),
            'Check Out': formatTime(record.check_out.time),
            'Working Hours': calculateWorkingHours(record.check_in.time, record.check_out.time),
            'Status': getOverallStatus(record).text,
            'Notes': record.notes || '-'
          });
        });
      });

      // Create employee summary
      const employeeSummary = Object.values(employeeData).map((emp: any) => {
        const totalDays = emp.records.length;
        const completeDays = emp.records.filter((r: AttendanceRecord) => r.check_out.time).length;
        const totalWorkingMinutes = emp.records.reduce((total: number, record: AttendanceRecord) => {
          if (record.check_in.time && record.check_out.time) {
            const checkIn = new Date(record.check_in.time);
            const checkOut = new Date(record.check_out.time);
            return total + (checkOut.getTime() - checkIn.getTime()) / (1000 * 60);
          }
          return total;
        }, 0);
        
        const avgWorkingHours = totalWorkingMinutes > 0 ? (totalWorkingMinutes / 60 / completeDays).toFixed(2) : '0';

        return {
          'Employee ID': emp.employee_id,
          'Employee Name': emp.full_name,
          'Total Days': totalDays,
          'Complete Days': completeDays,
          'Attendance Rate': `${totalDays > 0 ? ((completeDays / totalDays) * 100).toFixed(1) : 0}%`,
          'Total Working Hours': `${(totalWorkingMinutes / 60).toFixed(2)}h`,
          'Average Daily Hours': `${avgWorkingHours}h`
        };
      });

      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Add detailed data sheet
      const ws1 = XLSX.utils.json_to_sheet(detailedData);
      XLSX.utils.book_append_sheet(wb, ws1, "Daily Attendance");
      
      // Add employee summary sheet
      const ws2 = XLSX.utils.json_to_sheet(employeeSummary);
      XLSX.utils.book_append_sheet(wb, ws2, "Employee Summary");

      // Generate filename
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
      const filename = `monthly_report_${monthNames[month - 1]}_${year}.xlsx`;
      
      // Save file
      XLSX.writeFile(wb, filename);
      
      alert(`Monthly report for ${monthNames[month - 1]} ${year} exported successfully!`);
    } catch (error) {
      console.error('Error exporting monthly report:', error);
      alert('Failed to export monthly report. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'Rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getOverallStatus = (record: AttendanceRecord) => {
    if (record.check_out.time) {
      const allApproved = [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
        .every(status => status === 'Approved');
      const hasRejected = [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
        .some(status => status === 'Rejected');
      
      if (hasRejected) return { text: 'Rejected', class: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' };
      if (allApproved) return { text: 'Complete & Approved', class: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' };
      return { text: 'Complete - Pending Review', class: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' };
    } else if (record.check_in.time) {
      return { text: 'In Progress', class: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' };
    } else {
      return { text: 'Not Started', class: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300' };
    }
  };

  const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
    children, 
    className = "" 
  }) => (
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

  const formatTime = (datetime: string | null) => {
    if (!datetime) return '-';
    return new Date(datetime).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const calculateWorkingHours = (checkIn: string | null, checkOut: string | null) => {
    if (!checkIn || !checkOut) return '-';
    
    const checkInTime = new Date(checkIn);
    const checkOutTime = new Date(checkOut);
    const diffMs = checkOutTime.getTime() - checkInTime.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${diffHours}h ${diffMins}m`;
  };

  // Enhanced OpenStreetMap Component
  const MapView: React.FC<{ latitude: number; longitude: number; title: string }> = ({ 
    latitude, 
    longitude, 
    title 
  }) => {
    const [mapLoaded, setMapLoaded] = useState(false);
    const [mapError, setMapError] = useState(false);

    useEffect(() => {
      let map: any = null;
      
      const loadLeaflet = async () => {
        try {
          if (typeof window !== 'undefined' && window.L) {
            initMap();
            return;
          }

          if (!document.querySelector('link[href*="leaflet.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
            link.crossOrigin = '';
            document.head.appendChild(link);
          }

          if (!document.querySelector('script[src*="leaflet.js"]')) {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
            script.crossOrigin = '';
            
            script.onload = () => {
              setTimeout(initMap, 100);
            };
            
            script.onerror = () => {
              setMapError(true);
            };
            
            document.head.appendChild(script);
          } else {
            setTimeout(initMap, 100);
          }
        } catch (error) {
          console.error('Error loading Leaflet:', error);
          setMapError(true);
        }
      };

      const initMap = () => {
        try {
          const mapContainer = document.getElementById('map');
          if (!mapContainer || !window.L) return;

          mapContainer.innerHTML = '';

          map = window.L.map('map', {
            center: [latitude, longitude],
            zoom: 16,
            zoomControl: true,
            attributionControl: true
          });

          window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          }).addTo(map);

          const customIcon = window.L.divIcon({
            html: '<div style="background-color: #3B82F6; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            className: 'custom-marker',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          });

          window.L.marker([latitude, longitude], { icon: customIcon })
            .addTo(map)
            .bindPopup(`<strong>${title}</strong><br/>Lat: ${latitude}<br/>Lng: ${longitude}`)
            .openPopup();

          setMapLoaded(true);
        } catch (error) {
          console.error('Error initializing map:', error);
          setMapError(true);
        }
      };

      loadLeaflet();

      return () => {
        if (map) {
          try {
            map.remove();
          } catch (error) {
            console.error('Error removing map:', error);
          }
        }
      };
    }, [latitude, longitude, title]);

    if (mapError) {
      return (
        <div className="h-72 w-full bg-gray-100 dark:bg-gray-700 rounded-lg border border-gray-300 flex items-center justify-center">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <i className="fas fa-map-marked-alt text-2xl mb-2"></i>
            <p>Unable to load map</p>
            <p className="text-xs">Location: {latitude}, {longitude}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative">
        {!mapLoaded && (
          <div className="absolute inset-0 bg-gray-100 dark:bg-gray-700 rounded-lg border border-gray-300 flex items-center justify-center z-10">
            <div className="text-center text-gray-500 dark:text-gray-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
              <p>Loading map...</p>
            </div>
          </div>
        )}
        <div 
          id="map" 
          className="h-72 w-full rounded-lg border border-gray-300"
        />
      </div>
    );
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
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Error Loading Data</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchAttendance}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen dark:bg-gray-900">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Attendance Management
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Track and manage employee attendance records with approval system
        </p>
      </div>

      {/* Controls Section */}
      <div className="space-y-4 mb-6">
        {/* First Row - Basic Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={fetchAttendance}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
          >
            <i className="fas fa-sync-alt"></i>
            Refresh
          </button>

          <input
            type="text"
            placeholder="Search by name, employee ID, or notes..."
            value={searchTerm}
            onChange={handleSearch}
            className="flex-1 max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"
          />
        </div>

        {/* Second Row - Date Range and Export */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
          {/* Date Range Filters */}
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
              Date Range:
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleDateRangeFilter(e.target.value, endDate)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              placeholder="Start Date"
            />
            <span className="text-gray-500 dark:text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleDateRangeFilter(startDate, e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              placeholder="End Date"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => handleDateRangeFilter('', '')}
                className="px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          {/* Export Controls */}
          <div className="flex flex-col sm:flex-row gap-2 ml-auto">
            <button
              onClick={exportToExcel}
              disabled={exportLoading || filteredAttendance.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
            >
              {exportLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <i className="fas fa-file-excel"></i>
              )}
              Export Filtered Data
            </button>

            <div className="relative group">
              <button
                disabled={exportLoading}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
              >
                {exportLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <i className="fas fa-calendar-alt"></i>
                )}
                Monthly Report
                <i className="fas fa-chevron-down text-xs"></i>
              </button>
              
              {/* Dropdown Menu */}
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                <div className="p-2">
                  {/* Current Year */}
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 px-2 py-1">
                    {new Date().getFullYear()}
                  </div>
                  {Array.from({ length: 12 }, (_, i) => {
                    const month = i + 1;
                    const monthName = new Date(2024, i).toLocaleDateString('en-US', { month: 'long' });
                    return (
                      <button
                        key={month}
                        onClick={() => exportMonthlyReport(new Date().getFullYear(), month)}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                      >
                        {monthName} {new Date().getFullYear()}
                      </button>
                    );
                  })}
                  
                  {/* Previous Year */}
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 px-2 py-1 mt-2 border-t border-gray-200 dark:border-gray-600">
                    {new Date().getFullYear() - 1}
                  </div>
                  {Array.from({ length: 12 }, (_, i) => {
                    const month = i + 1;
                    const year = new Date().getFullYear() - 1;
                    const monthName = new Date(2024, i).toLocaleDateString('en-US', { month: 'long' });
                    return (
                      <button
                        key={`${year}-${month}`}
                        onClick={() => exportMonthlyReport(year, month)}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                      >
                        {monthName} {year}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Status */}
        {(startDate || endDate || searchTerm) && (
          <div className="text-sm text-gray-600 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <span className="font-medium">Active Filters:</span>
            {searchTerm && <span className="ml-2">Search: "{searchTerm}"</span>}
            {startDate && <span className="ml-2">From: {formatDate(startDate)}</span>}
            {endDate && <span className="ml-2">To: {formatDate(endDate)}</span>}
            <span className="ml-2">• Showing {filteredAttendance.length} of {attendance.length} records</span>
          </div>
        )}
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <i className="fas fa-calendar-check text-blue-600 dark:text-blue-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Records</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{filteredAttendance.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <i className="fas fa-check-circle text-green-600 dark:text-green-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Complete</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {filteredAttendance.filter(record => record.check_out.time).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
              <i className="fas fa-clock text-yellow-600 dark:text-yellow-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending Review</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {filteredAttendance.filter(record => 
                  [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
                    .some(status => status === 'Pending')
                ).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
              <i className="fas fa-times-circle text-red-600 dark:text-red-400"></i>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Rejected</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {filteredAttendance.filter(record => 
                  [record.check_in.status, record.check_out.status, record.break_in.status, record.break_out.status]
                    .some(status => status === 'Rejected')
                ).length}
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
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Check In
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Check Out
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Working Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
              {filteredAttendance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    {searchTerm || startDate || endDate ? 'No attendance records found matching your criteria' : 'No attendance records found'}
                  </td>
                </tr>
              ) : (
                filteredAttendance.map((record) => {
                  const overallStatus = getOverallStatus(record);
                  return (
                    <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                            {getInitials(record.user.full_name)}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {record.user.full_name}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {record.user.employee_id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {formatDate(record.date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {formatTime(record.check_in.time)}
                        </div>
                        <Badge className={getStatusBadge(record.check_in.status)}>
                          {record.check_in.status}
                        </Badge>
                        {record.check_in.latitude && record.check_in.longitude && (
                          <button
                            className="block text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mt-1"
                            onClick={() => handleShowMap(record, 'check_in')}
                          >
                            View Location
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {formatTime(record.check_out.time)}
                        </div>
                        {record.check_out.time && (
                          <>
                            <Badge className={getStatusBadge(record.check_out.status)}>
                              {record.check_out.status}
                            </Badge>
                            {record.check_out.latitude && record.check_out.longitude && (
                              <button
                                className="block text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mt-1"
                                onClick={() => handleShowMap(record, 'check_out')}
                              >
                                View Location
                              </button>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {calculateWorkingHours(record.check_in.time, record.check_out.time)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className={overallStatus.class}>
                          {overallStatus.text}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1">
                          <button
                            className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40 transition-colors"
                            onClick={() => handleDetail(record)}
                          >
                            Detail
                          </button>
                          
                          {/* Approve/Reject buttons for pending actions */}
                          {record.check_in.status === 'Pending' && (
                            <>
                              <button
                                className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'check_in', 'Approved')}
                              >
                                ✓ In
                              </button>
                              <button
                                className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'check_in', 'Rejected')}
                              >
                                ✕ In
                              </button>
                            </>
                          )}
                          
                          {record.check_out.time && record.check_out.status === 'Pending' && (
                            <>
                              <button
                                className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'check_out', 'Approved')}
                              >
                                ✓ Out
                              </button>
                              <button
                                className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'check_out', 'Rejected')}
                              >
                                ✕ Out
                              </button>
                            </>
                          )}

                          {record.break_in.time && record.break_in.status === 'Pending' && (
                            <>
                              <button
                                className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'break_in', 'Approved')}
                              >
                                ✓ Br-In
                              </button>
                              <button
                                className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'break_in', 'Rejected')}
                              >
                                ✕ Br-In
                              </button>
                            </>
                          )}

                          {record.break_out.time && record.break_out.status === 'Pending' && (
                            <>
                              <button
                                className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'break_out', 'Approved')}
                              >
                                ✓ Br-Out
                              </button>
                              <button
                                className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                                onClick={() => handleApproveReject(record.id, 'break_out', 'Rejected')}
                              >
                                ✕ Br-Out
                              </button>
                            </>
                          )}
                          
                          <button
                            className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors"
                            onClick={() => handleDelete(record.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedRecord && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Attendance Details</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Employee Info */}
              <div className="space-y-4">
                <div className="flex justify-center lg:justify-start mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {getInitials(selectedRecord.user.full_name)}
                  </div>
                </div>
                
                <div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">Employee:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">{selectedRecord.user.full_name}</span>
                </div>
                
                <div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">Employee ID:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">{selectedRecord.user.employee_id}</span>
                </div>
                
                <div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">Date:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">{formatDate(selectedRecord.date)}</span>
                </div>

                <div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">Working Hours:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">
                    {calculateWorkingHours(selectedRecord.check_in.time, selectedRecord.check_out.time)}
                  </span>
                </div>
                
                {selectedRecord.notes && (
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">Notes:</span>
                    <div className="ml-2 text-gray-900 dark:text-white text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded mt-1">
                      {selectedRecord.notes}
                    </div>
                  </div>
                )}
              </div>

              {/* Attendance Actions */}
              <div className="space-y-4">
                {/* Check In */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Check In</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Time:</span>
                      <span className="ml-2 text-gray-900 dark:text-white">{formatTime(selectedRecord.check_in.time)}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Status:</span>
                      <span className="ml-2">
                        <Badge className={getStatusBadge(selectedRecord.check_in.status)}>
                          {selectedRecord.check_in.status}
                        </Badge>
                      </span>
                    </div>
                    {selectedRecord.check_in.location && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Location:</span>
                        <div className="ml-2 text-gray-900 dark:text-white text-sm">
                          {selectedRecord.check_in.location}
                        </div>
                      </div>
                    )}
                    {selectedRecord.check_in.image && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Image:</span>
                        <div className="mt-2">
                          <img
                            src={selectedRecord.check_in.image}
                            alt="Check-in"
                            className="w-full max-w-xs rounded-lg border border-gray-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {selectedRecord.check_in.status === 'Pending' && (
                      <div className="flex gap-2 mt-2">
                        <button
                          className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100"
                          onClick={() => {
                            handleApproveReject(selectedRecord.id, 'check_in', 'Approved');
                            setShowDetailModal(false);
                          }}
                        >
                          Approve
                        </button>
                        <button
                          className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                          onClick={() => {
                            handleApproveReject(selectedRecord.id, 'check_in', 'Rejected');
                            setShowDetailModal(false);
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Check Out */}
                {selectedRecord.check_out.time && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Check Out</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Time:</span>
                        <span className="ml-2 text-gray-900 dark:text-white">{formatTime(selectedRecord.check_out.time)}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Status:</span>
                        <span className="ml-2">
                          <Badge className={getStatusBadge(selectedRecord.check_out.status)}>
                            {selectedRecord.check_out.status}
                          </Badge>
                        </span>
                      </div>
                      {selectedRecord.check_out.location && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Location:</span>
                          <div className="ml-2 text-gray-900 dark:text-white text-sm">
                            {selectedRecord.check_out.location}
                          </div>
                        </div>
                      )}
                      {selectedRecord.check_out.image && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Image:</span>
                          <div className="mt-2">
                            <img
                              src={selectedRecord.check_out.image}
                              alt="Check-out"
                              className="w-full max-w-xs rounded-lg border border-gray-300"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {selectedRecord.check_out.status === 'Pending' && (
                        <div className="flex gap-2 mt-2">
                          <button
                            className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'check_out', 'Approved');
                              setShowDetailModal(false);
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'check_out', 'Rejected');
                              setShowDetailModal(false);
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Break In */}
                {selectedRecord.break_in.time && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Break In</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Time:</span>
                        <span className="ml-2 text-gray-900 dark:text-white">{formatTime(selectedRecord.break_in.time)}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Status:</span>
                        <span className="ml-2">
                          <Badge className={getStatusBadge(selectedRecord.break_in.status)}>
                            {selectedRecord.break_in.status}
                          </Badge>
                        </span>
                      </div>
                      {selectedRecord.break_in.image && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Image:</span>
                          <div className="mt-2">
                            <img
                              src={selectedRecord.break_in.image}
                              alt="Break-in"
                              className="w-full max-w-xs rounded-lg border border-gray-300"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {selectedRecord.break_in.status === 'Pending' && (
                        <div className="flex gap-2 mt-2">
                          <button
                            className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'break_in', 'Approved');
                              setShowDetailModal(false);
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'break_in', 'Rejected');
                              setShowDetailModal(false);
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Break Out */}
                {selectedRecord.break_out.time && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Break Out</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Time:</span>
                        <span className="ml-2 text-gray-900 dark:text-white">{formatTime(selectedRecord.break_out.time)}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">Status:</span>
                        <span className="ml-2">
                          <Badge className={getStatusBadge(selectedRecord.break_out.status)}>
                            {selectedRecord.break_out.status}
                          </Badge>
                        </span>
                      </div>
                      {selectedRecord.break_out.image && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Image:</span>
                          <div className="mt-2">
                            <img
                              src={selectedRecord.break_out.image}
                              alt="Break-out"
                              className="w-full max-w-xs rounded-lg border border-gray-300"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {selectedRecord.break_out.status === 'Pending' && (
                        <div className="flex gap-2 mt-2">
                          <button
                            className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded-md hover:bg-green-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'break_out', 'Approved');
                              setShowDetailModal(false);
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                            onClick={() => {
                              handleApproveReject(selectedRecord.id, 'break_out', 'Rejected');
                              setShowDetailModal(false);
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => setShowDetailModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Modal */}
      {showMapModal && selectedMapData && selectedRecord && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900 bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto dark:bg-gray-800">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">
              {selectedMapData.title}
            </h2>
            
            <div className="mb-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Employee: {selectedRecord.user.full_name}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Date: {formatDate(selectedRecord.date)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Coordinates: {selectedMapData.latitude}, {selectedMapData.longitude}
              </div>
            </div>
            
            <MapView
              latitude={selectedMapData.latitude}
              longitude={selectedMapData.longitude}
              title={selectedMapData.title}
            />
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
                onClick={() => setShowMapModal(false)}
              >
                Close
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                onClick={() => {
                  const url = `https://www.openstreetmap.org/?mlat=${selectedMapData.latitude}&mlon=${selectedMapData.longitude}#map=16/${selectedMapData.latitude}/${selectedMapData.longitude}`;
                  window.open(url, '_blank');
                }}
              >
                Open in OpenStreetMap
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Global type declaration for Leaflet
declare global {
  interface Window {
    L: any;
  }
}