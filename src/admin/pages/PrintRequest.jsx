import React, { useState, useEffect, useCallback } from "react";
import AdminSidebar from "../components/AdminSidebar";
import PendingRequestsTable from "../components/printRequest/PendingRequestsTable";
import { supabase } from "../../supabaseClient"; 

function Request() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [requests, setRequests] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Defined outside useEffect so we can call it if we ever need to refresh manually
  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from("print_transaction")
        .select(`
          transaction_id,
          request_id,
          status,
          tokens_deducted,
          print_request:print_request!print_transaction_request_id_fkey (
            request_id,
            file_name,
            datetime_requested,
            paper_size,
            num_pages,
            num_copies,
            print_type,
            student (
              user_id,
              full_name,
              profile_photo,
              email
            )
          )
        `)
        .eq("status", "Pending")
        // Note: Sort logic might vary based on your schema setup, 
        // usually sorting by transaction_id desc is safer for "newest first"
        .order("transaction_id", { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedRequests = data.map((transaction) => ({
          // We need both IDs for different operations
          id: transaction.print_request.request_id, // For RPC (Approve)
          transaction_id: transaction.transaction_id, // For Update (Decline)
          status: transaction.status,
          tokens_deducted: transaction.tokens_deducted, 

          // Student info
          studentName: transaction.print_request.student?.full_name || "Unknown",
          studentId: transaction.print_request.student?.user_id,
          studentEmail: transaction.print_request.student?.email,
          profilePhoto: transaction.print_request.student?.profile_photo,
            
          // Document/Request info
          document: transaction.print_request.file_name,
          submitted: new Date(transaction.print_request.datetime_requested).toLocaleString(),
          
          // Spread remaining data for details view
          ...transaction.print_request,
        }));
        setRequests(formattedRequests);
      }
    } catch (err) {
      console.error("Error fetching requests:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);


  // ✅ APPROVE: Uses the RPC function to Add to Queue + Approve Transaction
  const handleApprove = async (req) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert("You must be logged in.");
        return;
      }

      // Call the Database Function
      const { error } = await supabase.rpc("approve_print_request", {
        p_request_id: req.id, // req.id is mapped to request_id
        p_admin_id: user.id
      });

      if (error) throw error;

      // Success: Remove from UI immediately
      setRequests((prev) => prev.filter((r) => r.transaction_id !== req.transaction_id));
      console.log(`✅ Request ${req.id} approved and queued.`);

    } catch (err) {
      console.error("❌ Error approving request:", err.message);
      alert(`Failed to approve: ${err.message}`);
    }
  };


  // ✅ DECLINE: Updates the Transaction status directly
  const handleDecline = async (req) => {
    if (!window.confirm("Are you sure you want to decline this request?")) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("print_transaction")
        .update({ 
          status: "Declined", // Make sure this matches your DB Enum (e.g. 'Declined' or 'Cancelled')
          issued_by: user.id,
          datetime_approved: new Date().toISOString() // We use this field for decision time
        })
        .eq("transaction_id", req.transaction_id); // Use transaction_id, NOT request_id

      if (error) throw error;

      // Success: Remove from UI immediately
      setRequests((prev) => prev.filter((r) => r.transaction_id !== req.transaction_id));
      console.log(`🚫 Request ${req.transaction_id} declined.`);

    } catch (err) {
      console.error("❌ Error declining request:", err.message);
      alert(`Failed to decline: ${err.message}`);
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">Loading requests...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-red-500">Error fetching data: {error}</p>
        </div>
      );
    }
    
    if (requests.length === 0) {
      return (
         <div className="bg-white rounded-3xl p-6 shadow-md flex-1 overflow-hidden flex flex-col items-center justify-center">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">
              Pending Print Requests
            </h2>
            <p className="text-gray-500">No pending requests found.</p>
         </div>
      )
    }

    return (
      <PendingRequestsTable
        requests={requests}
        onApprove={handleApprove}
        onDecline={handleDecline}
      />
    );
  };

  return (
    <div className="fade-in flex h-screen bg-sky-100 overflow-hidden">
      <AdminSidebar 
        isOpen={isOpen} 
        setIsOpen={setIsOpen}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Mobile Hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 bg-white p-2 rounded-lg shadow-lg"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <main className="flex-1 h-screen overflow-y-auto p-4 sm:p-6 lg:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6 truncate">
          Manage Print Request
        </h1>

        {renderContent()}
      </main>
    </div>
  );
}

export default Request;