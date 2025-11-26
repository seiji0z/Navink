import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar";
import ActionsCard from "../components/printRequest/ActionsCard";
import StudentInfoCard from "../components/printRequest/StudentInfoCard";
import PrintSettingsCard from "../components/printRequest/PrintSettingsCard";
import FilesSubmittedCard from "../components/printRequest/FilesSubmittedCard";
import DocumentPreviewCard from "../components/printRequest/DocumentPreviewCard"; 
import { supabase } from "../../supabaseClient"; 

// Helper function
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  if (!bytes) return 'N/A';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function PrintRequest() {
  const location = useLocation();
  const navigate = useNavigate();
  const request = location.state;

  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileInfo, setFileInfo] = useState({
    name: request?.document,
    size: "Loading...", 
  });

  // --- Get Admin User & File Preview URL ---
  useEffect(() => {
    const fetchAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setAdminUser(user);
    };

    const fetchFileData = async () => {
      if (request?.studentId && request?.document) {
        
        const folderPath = request.studentId; 
        const fileName = request.document;   
        const fullPath = `${folderPath}/${fileName}`; 

        console.log("📁 Folder:", folderPath, "📄 File:", fileName);

        // Get File Size
        const { data: listData, error: listError } = await supabase.storage
          .from("print-files")
          .list(folderPath, {
            search: fileName,
            limit: 1,
          });

        if (listError || !listData || listData.length === 0) {
          console.error("File listing error:", listError ? listError.message : "Not found");
          setFileInfo((prev) => ({ ...prev, size: "N/A" }));
        } else {
          setFileInfo((prev) => ({ 
            ...prev, 
            size: formatBytes(listData[0].metadata.size) 
          }));
        }

        // Get Preview URL
        const { data: urlData, error: urlError } = await supabase.storage
          .from("print-files")
          .createSignedUrl(fullPath, 3600); 

        if (urlError) {
          console.error("Signed URL error:", urlError);
        } else {
          setPreviewUrl(urlData.signedUrl);
        }
      } else {
         console.warn("Missing studentId or document in request state.");
         setFileInfo((prev) => ({ ...prev, size: "N/A" }));
      }
    };

    fetchAdmin();
    fetchFileData();
  }, [request]);

  if (!request) {
    return <div className="p-8 text-center text-gray-500">Request not found. Go back and try again.</div>;
  }

  const handleBack = () => navigate(-1);

  const printSettings = {
    copies: request.num_copies,
    paperSize: request.paper_size,
    colorMode: request.print_type,
    sided: "N/A", 
    tokenCost: request.tokens_deducted,
  };
  
  // --- Download Logic ---
  const handleDownload = async () => {
    setLoading(true);
    const filePath = `${request.studentId}/${request.document}`;
    
    const { data, error } = await supabase.storage
      .from("print-files")
      .createSignedUrl(filePath, 60, { download: true });

    if (error || !data?.signedUrl) {
      alert("Download failed: " + (error?.message || "Unknown error"));
    } else {
      window.location.assign(data.signedUrl);
    }
    setLoading(false);
  };

  const files = [{
    name: request.document,
    size: fileInfo.size,
    onDownload: handleDownload,
  }];

  // --- APPROVE LOGIC (Updated for new RPC) ---
  const handleApprove = async () => {
    if (!adminUser) return alert("Admin session missing. Please refresh.");
    if (!confirm("Approve this request and send to queue?")) return;

    setLoading(true);
    setError(null);

    try {
      // ✅ UPDATED: Removed p_transaction_id, using only p_request_id and p_admin_id
      const { error } = await supabase.rpc('approve_print_request', {
        p_request_id: request.id, 
        p_admin_id: adminUser.id
      });

      if (error) throw error;

      alert("Request approved & queued!");
      navigate(-1);
    } catch (err) {
      console.error(err);
      setError(err.message);
      alert("Approval failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- DECLINE LOGIC (Correctly uses print_transaction) ---
  const handleDecline = async () => {
    if (!adminUser) return alert("Admin session missing. Please refresh.");
    if (remarks.trim() === "" && !confirm("Decline without remarks?")) return;
    if (remarks.trim() !== "" && !confirm("Decline this request?")) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Update Transaction Status
      const { error: txError } = await supabase
        .from("print_transaction")
        .update({
          status: "Declined",
          issued_by: adminUser.id,
          datetime_approved: new Date().toISOString() // Using this as 'decision time'
        })
        .eq("transaction_id", request.transaction_id); // Use transaction_id

      if (txError) throw txError;

      // 2. Add Remarks to Request (Optional)
      if (remarks.trim() !== "") {
        await supabase
          .from("print_request")
          .update({ remarks: remarks })
          .eq("request_id", request.id);
      }

      alert("Request declined.");
      navigate(-1);
    } catch (err) {
      console.error(err);
      setError(err.message);
      alert("Decline failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in flex h-screen overflow-hidden bg-sky-100">
      <AdminSidebar 
        isOpen={isOpen} 
        setIsOpen={setIsOpen}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 bg-white p-2 rounded-lg shadow-lg"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <main className="flex-1 h-screen overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="bg-white rounded-3xl shadow-md p-4 sm:p-6 w-full">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 border-b pb-4 gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 truncate">Review Print Request</h1>
            <button
              onClick={handleBack}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-medium px-4 py-2 rounded-lg transition shadow-sm whitespace-nowrap"
            >
              Back
            </button>
          </div>

          {/* Error Banner */}
          {error && (
             <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-4">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
             </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              <ActionsCard
                onApprove={handleApprove}
                onDecline={handleDecline}
                remarks={remarks}
                setRemarks={setRemarks}
                disabled={loading}
              />
              <StudentInfoCard
                studentName={request.studentName}
                studentId={request.studentId}
                studentEmail={request.studentEmail}
              />
              <PrintSettingsCard settings={printSettings} />
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <FilesSubmittedCard files={files} />
              <DocumentPreviewCard previewUrl={previewUrl} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PrintRequest;