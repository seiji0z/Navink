import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { supabase } from "../supabaseClient";

import searchIcon from "../assets/icons/search-icon.png";
import pendingIcon from "../assets/icons/pending-icon.png";
import completeIcon from "../assets/icons/complete-icon.png";
import errorIcon from "../assets/icons/declined-icon.png"; 

function HistoryPage() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false); 
  
  const [filterDate, setFilterDate] = useState("");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch print history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          setFiles([]);
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("print_transaction")
          .select(`
            transaction_id,
            status,
            tokens_deducted,
            datetime_approved,
            print_request!inner (
              file_name,
              num_pages,
              datetime_requested,
              student_id
            )
          `)
          .order("datetime_approved", { ascending: false });

        if (error) throw error;

        const studentHistory = data
          .filter((item) => item.print_request?.student_id === user.id)
          .map((item, index) => {
            const txDate = new Date(item.print_request?.datetime_requested);
            
            return {
              id: item.transaction_id || `TRX-${index + 1}`,
              name: item.print_request?.file_name || "Untitled",
              // Store rawDate for filtering logic
              rawDate: txDate,
              // Store formatted string for display
              date: txDate.toLocaleString(),
              status: 
                ["Collected", "Printed"].includes(item.status) ? "Complete" :
                ["Approved", "Pending"].includes(item.status) ? "Pending" : 
                item.status,
              pages: item.print_request?.num_pages || 0,
              token: item.tokens_deducted || 0,
            };
          });

        setFiles(studentHistory);
      } catch (err) {
        console.error("Error fetching print history:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredFiles = files.filter(
    (file) => {
      // Search Logic
      const matchesSearch = 
        file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(file.id).toLowerCase().includes(searchTerm.toLowerCase());

      // Status Logic
      const matchesStatus = filterStatus === "All" || file.status === filterStatus;

      // Date Logic
      let matchesDate = true;
      if (filterDate) {
        // Convert the file's raw date to YYYY-MM-DD string to compare with input
        const fileDateStr = file.rawDate.toLocaleDateString('en-CA');
        matchesDate = fileDateStr === filterDate;
      }

      return matchesSearch && matchesStatus && matchesDate;
    }
  );

  const renderStatusBadge = (status) => {
    const config = {
      Pending: { color: "text-orange-700 bg-orange-100", icon: pendingIcon },
      Complete: { color: "text-green-700 bg-green-100", icon: completeIcon },
      Cancelled: { color: "text-gray-600 bg-gray-200", icon: errorIcon },
      Default: { color: "text-red-700 bg-red-100", icon: errorIcon }
    };

    const style = config[status] || config.Default;

    return (
      <span className={`inline-flex items-center text-xs font-semibold px-2 py-1 rounded-lg ${style.color}`}>
        <img src={style.icon} alt={status} className="w-3 h-3 mr-1" />
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-sky-100">
        <p className="text-gray-500 text-lg animate-pulse">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-sky-100 relative overflow-hidden">
      
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Wrapper */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
        ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <Sidebar 
          isOpen={isOpen} 
          setIsOpen={setIsOpen} 
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />
      </div>

      {/* Mobile Hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-40 bg-white p-2 rounded-lg shadow-lg text-navi"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col h-screen overflow-y-auto w-full">
        {/* Header */}
        <div className="flex justify-end sm:justify-between items-center mb-6 pl-12 sm:pl-0">
          <h2 className="hidden sm:block text-2xl sm:text-3xl font-semibold text-navi">History</h2>
        </div>

        <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-md flex-1 flex flex-col min-h-[500px]">
          
          {/* Controls: Search & Filter */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between mb-6 gap-3">
            <div className="flex flex-col sm:flex-row items-stretch gap-2 w-full md:w-auto">
              
              {/* Search Bar */}
              <div className="flex items-center w-full md:w-[320px] lg:w-[400px] border border-gray-300 rounded-xl sm:rounded-full focus-within:ring-2 focus-within:ring-sky-200 transition-all overflow-hidden">
                <input
                  type="text"
                  placeholder="Search File Name or ID"
                  className="flex-1 px-4 py-2.5 text-gray-700 text-sm focus:outline-none bg-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button 
                  className="bg-[#1F6D8B] hover:bg-sky-700 px-5 h-full transition-colors flex items-center justify-center shrink-0"
                  style={{ minHeight: '44px' }} 
                >
                  <img src={searchIcon} alt="Search" className="w-4 h-4 brightness-0 invert" />
                </button>
              </div>

              {/* Date Filter*/}
              <div className="relative flex items-center">
                 <input 
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="border border-gray-300 rounded-xl sm:rounded-full px-4 py-2.5 text-sm text-gray-500 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-sky-200 cursor-pointer w-full sm:w-auto"
                 />
                 {filterDate && (
                   <button 
                    onClick={() => setFilterDate("")}
                    className="absolute right-8 sm:right-3 text-gray-400 hover:text-red-500 font-bold"
                    title="Clear Date"
                   >
                     &times;
                   </button>
                 )}
              </div>
            </div>

            {/* Filter Dropdown */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-sky-200 bg-white w-full md:w-auto cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Complete">Complete</option>
              <option value="Declined">Declined</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="hidden md:block overflow-x-auto flex-1">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="text-gray-500 border-b border-gray-100">
                  <th className="pb-3 pr-4 font-medium">Submitted Date</th>
                  <th className="pb-3 pr-4 font-medium">File ID</th>
                  <th className="pb-3 pr-4 font-medium">File Name</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 pr-4 font-medium">Pages</th>
                  <th className="pb-3 font-medium">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredFiles.length > 0 ? (
                  filteredFiles.map((file, index) => (
                    <tr key={index} className="hover:bg-sky-50 transition-colors group">
                      <td className="py-3 pr-4 text-gray-600">{file.date}</td>
                      <td className="py-3 pr-4 text-xs text-gray-400 font-mono">{file.id}</td>
                      <td className="py-3 pr-4 font-medium text-navi max-w-[200px] truncate" title={file.name}>
                        {file.name}
                      </td>
                      <td className="py-3 pr-4">{renderStatusBadge(file.status)}</td>
                      <td className="py-3 pr-4 text-gray-600 pl-4">{file.pages}</td>
                      <td className="py-3 font-semibold text-green-600">{file.token}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-gray-400 italic">
                      No print records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3 flex-1 overflow-y-auto pb-4">
             {filteredFiles.length > 0 ? (
               filteredFiles.map((file, index) => (
                 <div key={index} className="border border-gray-200 rounded-2xl p-4 bg-gray-50 flex flex-col gap-3 shadow-sm">
                   {/* Card Header: Name & Status */}
                   <div className="flex justify-between items-start gap-2">
                       <div className="min-w-0">
                           <p className="font-semibold text-navi truncate" title={file.name}>{file.name}</p>
                           <p className="text-xs text-gray-400 mt-0.5">{file.date}</p>
                       </div>
                       <div className="shrink-0">
                           {renderStatusBadge(file.status)}
                       </div>
                   </div>

                   {/* Card Body: Details Grid */}
                   <div className="grid grid-cols-2 gap-2 border-t border-gray-200 pt-3 text-sm">
                       <div>
                           <p className="text-xs text-gray-400 uppercase tracking-wide">ID</p>
                           <p className="font-mono text-gray-600 text-xs truncate" title={file.id}>{file.id}</p>
                       </div>
                       <div className="text-right">
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Cost</p>
                            <p className="font-bold text-green-600">{file.token} Tokens</p>
                       </div>
                       <div className="mt-1">
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Pages</p>
                            <p className="text-gray-700">{file.pages}</p>
                       </div>
                   </div>
                 </div>
               ))
             ) : (
               <div className="text-center py-8 text-gray-400 italic bg-gray-50 rounded-2xl border border-dashed">
                 No records found.
               </div>
             )}
          </div>

          {/* Footer / Pagination */}
          <div className="border-t border-gray-100 pt-4 mt-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-500">
            <span className="text-center sm:text-left">
              Showing <span className="font-semibold text-gray-700">{filteredFiles.length}</span> of {files.length} records
            </span>
            <div className="flex gap-2">
              <button disabled className="px-3 py-1 border rounded bg-gray-100 text-gray-400 cursor-not-allowed">Prev</button>
              <button className="px-3 py-1 bg-[#1F6D8B] text-white rounded shadow-sm hover:bg-sky-700 transition">1</button>
              <button disabled className="px-3 py-1 border rounded bg-gray-100 text-gray-400 cursor-not-allowed">Next</button>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default HistoryPage;