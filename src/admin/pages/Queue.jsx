import React, { useEffect, useState, useMemo, useCallback } from "react";
import { supabase } from "../../supabaseClient";
import AdminSidebar from "../components/AdminSidebar";
import QueueFilter from "../components/printQueue/QueueFilter";
import QueueStats from "../components/printQueue/QueueStats";
import QueueTable from "../components/printQueue/QueueTable";

// Status message mapper
const getConfirmMessage = (status) => {
  switch (status) {
    case "Waiting": return "Pause this print job (return to waiting)?";
    case "Cancelled": return "Are you sure you want to CANCEL this job?";
    case "Completed": return "Mark this job as COMPLETED? (It will be removed from the queue)";
    default: return "";
  }
};

// Custom hook for data management
function useQueueData() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch Data from SQL Function
  const fetchQueue = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("get_approved_queue");

    if (error) {
      console.error("Error fetching queue:", error);
    } else {
      setJobs(data || []);
    }
    setLoading(false);
  }, []);

  // Update Status Logic
  const updateStatus = async (queueId, newStatus) => {
    if (newStatus !== "Printing") {
      const msg = getConfirmMessage(newStatus);
      if (msg && !window.confirm(msg)) return;
    }

    const { error } = await supabase.rpc("update_queue_status", {
      p_queue_id: queueId,
      p_new_status: newStatus,
    });

    if (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status: " + error.message);
    } else {
      await fetchQueue();
    }
  };

  // Initial Fetch
  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  return { jobs, loading, updateStatus, refresh: fetchQueue };
}

function Queue() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { jobs, updateStatus, refresh } = useQueueData();

  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    status: "",
    printer: "",
    location: "",
  });

  // Calculates filtered list 
  const filteredJobs = useMemo(() => {
    let result = [...jobs];

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(
        (job) =>
          (job.student_name && job.student_name.toLowerCase().includes(lower)) ||
          (job.queue_id && job.queue_id.toString().includes(lower)) ||
          (job.file_name && job.file_name.toLowerCase().includes(lower))
      );
    }

    if (filters.status) {
      result = result.filter((job) => job.queue_status === filters.status);
    }
    if (filters.printer) {
      result = result.filter((job) => job.printer_name === filters.printer);
    }
    if (filters.location) {
      result = result.filter((job) => job.printer_location === filters.location);
    }

    return result;
  }, [jobs, searchTerm, filters]);

  const stats = useMemo(() => {
    const counts = { Waiting: 0, Printing: 0, Completed: 0, Cancelled: 0 };
    
    jobs.forEach((row) => {
      if (counts[row.queue_status] !== undefined) {
        counts[row.queue_status]++;
      }
    });

    return [
      { label: "Waiting", value: counts.Waiting, color: "text-yellow-600" },
      { label: "Printing", value: counts.Printing, color: "text-sky-600" },
      { label: "Completed", value: counts.Completed, color: "text-green-600" },
      { label: "Cancelled", value: counts.Cancelled, color: "text-red-600" },
    ];
  }, [jobs]);

  // Handlers
  const handleClearFilters = () => {
    setSearchTerm("");
    setFilters({ status: "", printer: "", location: "" });
  };

  return (
    <div className="fade-in flex h-screen bg-sky-100 overflow-hidden">
      {/* Mobile Sidebar Toggle */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-white rounded-full shadow-lg px-4 py-2 flex items-center text-xl font-bold text-gray-700"
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
      >
        ☰
      </button>

      <AdminSidebar 
        isOpen={isOpen} 
        setIsOpen={setIsOpen} 
        mobileOpen={mobileOpen} 
        setMobileOpen={setMobileOpen} 
      />

      <main className="flex-1 p-4 sm:p-8 flex flex-col overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Print Queue Control</h1>
          <button 
            onClick={refresh} 
            className="text-sm text-sky-600 hover:text-sky-800 underline"
          >
            Refresh List
          </button>
        </div>

        {/* Filters */}
        <QueueFilter
          onSearchChange={setSearchTerm}
          onFilterChange={(type, val) => setFilters(prev => ({ ...prev, [type]: val }))}
          onClear={handleClearFilters}
        />

        {/* Stats Cards */}
        <QueueStats stats={stats} />

        {/* The Table */}
        <QueueTable 
          jobs={filteredJobs} 
          onStatusUpdate={updateStatus} 
        />
      </main>
    </div>
  );
}

export default Queue;