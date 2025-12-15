import React, { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";

function PrintHistory() {
  const [printHistory, setPrintHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const statusColors = {
    Pending: "text-yellow-600",
    Approved: "text-sky-600",
    Printed: "text-blue-600",
    Collected: "text-green-600",
    Cancelled: "text-red-600",
    Complete: "text-green-600",
  };

  const handleCancel = async (requestId) => {
    const isConfirmed = window.confirm(
      "Are you sure you want to cancel this request?\n\nWARNING: Tokens deducted will NOT be refunded."
    );

    if (!isConfirmed) return;

    try {
      // FIX 1: Update 'print_request' instead of 'print_transaction'
      const { error } = await supabase
        .from("print_request") // Changed from print_transaction
        .update({ status: "Cancelled" })
        .eq("request_id", requestId);

      if (error) throw error;

      setPrintHistory((prevHistory) =>
        prevHistory.map((item) =>
          item.id === requestId ? { ...item, status: "Cancelled" } : item
        )
      );
      
      alert("Request cancelled successfully.");
    } catch (err) {
      console.error("Error cancelling request:", err.message);
      alert("Failed to cancel request. Please try again.");
    }
  };

  useEffect(() => {
    const fetchPrintHistory = async () => {
      try {
        setLoading(true);

        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) return;

        // FIX 2: Add 'status' to the main select list
        const { data, error } = await supabase
          .from("print_request")
          .select(`
            request_id,
            file_name,
            num_pages,
            student_id,
            status,  
            print_transaction!request_id (  
              tokens_deducted,
              status
            )
          `) // Added 'status' above so we get the request status too
          .eq("student_id", user.id)
          .order("datetime_requested", { ascending: false });

        if (error) throw error;

        const formatted = data.map((item) => {
          // FIX 3: Prioritize "Cancelled" from the request table, otherwise use transaction status
          const requestStatus = item.status; 
          const transactionStatus = item.print_transaction?.[0]?.status;

          // If request is explicitly cancelled, show that. Otherwise fallback to transaction or Pending.
          const finalStatus = requestStatus === "Cancelled" 
            ? "Cancelled" 
            : (transactionStatus || requestStatus || "Pending");

          return {
            id: item.request_id,
            name: item.file_name,
            status: finalStatus,
            pages: item.num_pages,
            tokens: item.print_transaction?.[0]?.tokens_deducted || 0,
          };
        });

        setPrintHistory(formatted);
      } catch (err) {
        console.error("Error fetching print history:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPrintHistory();
  }, []);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-md col-span-1 md:col-span-2 h-full flex flex-col min-h-[400px]">
      <div className="flex flex-row justify-between items-start mb-4 sm:mb-6 shrink-0 gap-4">
        <h3
          className="text-lg sm:text-xl font-medium text-gray-500 pt-2"
          style={{ fontFamily: "Poppins-SemiBold, sans-serif" }}
        >
          Print History
        </h3>

        <div className="text-right bg-blue-50 px-4 py-2 rounded-xl border border-blue-100">
          <p className="text-2xl sm:text-4xl font-bold text-blue-500 leading-none">
            {loading ? "..." : printHistory.length}
          </p>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            total prints
          </p>
        </div>
      </div>

      {/* DESKTOP VIEW */}
      <div className="hidden md:block overflow-x-auto flex-1 custom-scrollbar">
        {loading ? (
          <p className="text-gray-400 text-center">Loading print history...</p>
        ) : printHistory.length === 0 ? (
          <p className="text-gray-400 text-sm text-center italic py-4">No print history found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="text-gray-500 border-b">
                <th className="pb-2 pr-2 w-24">Reference</th> 
                <th className="pb-2 pr-2">File Name</th>
                <th className="pb-2 pr-2">Status</th>
                <th className="pb-2 pr-2">Pages</th>
                <th className="pb-2 pr-2">Cost</th>
                <th className="pb-2 pr-2">Action</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              {printHistory.map((file) => (
                <tr key={file.id} className="border-t hover:bg-gray-50">
                  <td className="py-3 pr-2 whitespace-nowrap text-gray-400 font-mono text-xs">
                    <span title={file.id}>#{file.id.substring(0, 8)}</span>
                  </td>
                  
                  <td className="py-3 pr-2 max-w-[200px]">
                    <div className="truncate font-medium text-gray-700" title={file.name}>
                      {file.name}
                    </div>
                  </td>
                  
                  <td className={`py-3 pr-2 font-medium ${statusColors[file.status] || "text-gray-500"}`}>
                    {file.status}
                  </td>
                  
                  <td className="py-3 pr-2">{file.pages}</td>
                  
                  <td className="py-3 pr-2">{file.tokens} tkns</td>
                  
                  <td className="py-3 pr-2">
                    {file.status === "Pending" ? (
                      <button
                        onClick={() => handleCancel(file.id)}
                        className="text-xs text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-md transition-colors shadow-sm"
                      >
                        Cancel
                      </button>
                    ) : (
                      <span className="text-gray-300 text-xs px-2">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* MOBILE VIEW */}
      <div className="md:hidden flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
        {loading ? (
          <p className="text-gray-400 text-center py-8">Loading...</p>
        ) : printHistory.length === 0 ? (
          <p className="text-gray-400 text-sm text-center italic py-4">No history.</p>
        ) : (
          printHistory.map((file) => (
            <div key={file.id} className="border border-gray-200 rounded-xl p-4 bg-gray-50 hover:bg-white shadow-sm transition-colors">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navi truncate pr-2" title={file.name}>{file.name}</p>
                  <p className="text-xs text-gray-400 font-mono">Ref: #{file.id.substring(0, 8)}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-md bg-white border ${statusColors[file.status] || "text-gray-500 border-gray-200"}`}>
                  {file.status}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-2 mt-1">
                <div>
                  <p className="text-xs text-gray-400">Pages</p>
                  <p className="text-sm font-medium text-gray-700">{file.pages}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Cost</p>
                  <p className="text-sm font-medium text-green-600">{file.tokens} tkns</p>
                </div>
              </div>

              {file.status === "Pending" && (
                <div className="mt-3 pt-2 border-t border-gray-100 flex justify-end">
                   <button
                        onClick={() => handleCancel(file.id)}
                        className="text-xs text-red-500 font-medium hover:text-red-700 hover:underline"
                      >
                        Cancel Request
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default PrintHistory;