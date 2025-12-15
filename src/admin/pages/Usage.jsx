import React, { useState, useEffect } from "react";
import AdminSidebar from "../components/AdminSidebar";
import GenerateReportCard from "../components/usage/GenerateReportCard";
import GeneratedReportsTable from "../components/usage/GeneratedReportsTable";
import ReportPreview from "../components/usage/ReportPreview";
import { supabase } from "../../supabaseClient";

function Usage() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewData, setPreviewData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  async function fetchReports() {
    setLoading(true);
    const { data, error } = await supabase
      .from("report")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reports:", error.message);
    } else {
      setReports(
        data.map((r) => ({
          id: r.id,
          name: r.name,
          type: r.type,
          dateRange: r.date_range,
          generatedBy: r.generated_by,
          file_path: r.file_path,
        }))
      );
    }
    setLoading(false);
  }

  async function handleGenerate({
    type,
    dateRange,
    year,
    specificUser,
    selectedDate,
    selectedMonth,
    selectedWeek,
    startDate,
    endDate,
  }) {
    if (!type) {
      alert("Please select a report type.");
      return;
    }

    const currentDate = new Date().toISOString().split("T")[0];
    const generatedBy = specificUser ? `Admin for ${specificUser}` : "Admin";
    const name = `${type} - ${dateRange}${year ? " " + year : ""}`.trim();

    try {
      let query = supabase
        .from("print_request")
        .select(`
          *,
          student:student!printrequest_student_id_fkey(full_name),
          printer:printer!printrequest_printer_id_fkey(printer_name),
          print_transaction:print_transaction!print_transaction_request_id_fkey(
            tokens_deducted,
            issued_by,
            datetime_approved,
            status,
            staff:staff!printtransaction_issued_by_fkey(full_name),
            feedback:feedback!feedback_transaction_id_fkey(rating)
          )
        `);

      if (type === "Daily Summary" && selectedDate) {
        const start = `${selectedDate}T00:00:00`;
        const end = `${selectedDate}T23:59:59`;
        query = query.gte("datetime_requested", start).lt("datetime_requested", end);
      } else if ((type === "Weekly Usage" || type === "Monthly Overview") && selectedMonth && year) {
        const monthStr = String(selectedMonth).padStart(2, "0");
        const startOfMonth = `${year}-${monthStr}-01T00:00:00`;
        const lastDay = new Date(year, selectedMonth, 0).getDate();
        const endOfMonth = `${year}-${monthStr}-${lastDay}T23:59:59`;

        if (type === "Monthly Overview") {
          query = query.gte("datetime_requested", startOfMonth).lt(endOfMonth + "9");
        } else if (type === "Weekly Usage" && selectedWeek) {
          const firstDay = new Date(year, selectedMonth - 1, 1);
          const dayOfWeek = firstDay.getDay();
          const diffToMonday = dayOfWeek === 0 ? 1 : 1 - dayOfWeek;
          const weekStart = new Date(firstDay);
          weekStart.setDate(firstDay.getDate() + diffToMonday + (selectedWeek - 1) * 7);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);

          const startStr = weekStart.toISOString().split("T")[0] + "T00:00:00";
          const endStr = weekEnd.toISOString().split("T")[0] + "T23:59:59";
          query = query.gte("datetime_requested", startStr).lt("datetime_requested", endStr);
        }
      } else if (type === "Semester Report" && startDate && endDate) {
        const start = `${startDate}T00:00:00`;
        const end = `${endDate}T23:59:59`;
        query = query.gte("datetime_requested", start).lt("datetime_requested", end);
      }

      const { data: requests, error } = await query;
      if (error) throw error;
      if (!requests || requests.length === 0) {
        alert("No print requests found.");
        return;
      }

      const { data: queue } = await supabase.from("print_queue").select("queue_status");

      const totalRequests = requests.length;
      const totalPages = requests.reduce((s, r) => s + (r.num_pages || 0) * (r.num_copies || 1), 0);
      const totalTokens = requests.reduce((s, r) => s + (r.print_transaction?.tokens_deducted || 0), 0);
      const avgTokensPerPage = totalPages > 0 ? (totalTokens / totalPages).toFixed(2) : "0.00";

      const colorPrints = requests.filter(r => r.print_type === "Color").length;
      const grayscalePrints = requests.filter(r => r.print_type === "Grayscale").length;

      const pagesOverTime = {};
      const tokensPerUser = {};
      const statusCounts = {};
      const printerUsage = {};
      const peakHours = {};
      const approvalTimes = [];
      const staffPerformance = {};
      const ratings = [];

      requests.forEach(r => {
        const date = new Date(r.datetime_requested).toISOString().split("T")[0];
        const hour = new Date(r.datetime_requested).getHours();
        const pages = (r.num_pages || 0) * (r.num_copies || 1);
        const userName = r.student?.full_name || "Unknown";
        const printerName = r.printer?.printer_name || "Unknown";
        const status = r.status || "Pending";
        const staffName = r.print_transaction?.staff?.full_name || "Unassigned";

        pagesOverTime[date] = (pagesOverTime[date] || 0) + pages;
        tokensPerUser[userName] = (tokensPerUser[userName] || 0) + (r.print_transaction?.tokens_deducted || 0);
        statusCounts[status] = (statusCounts[status] || 0) + 1;
        printerUsage[printerName] = (printerUsage[printerName] || 0) + 1;
        peakHours[hour] = (peakHours[hour] || 0) + 1;
        staffPerformance[staffName] = (staffPerformance[staffName] || 0) + 1;

        if (r.print_transaction?.datetime_approved) {
          const diff = new Date(r.print_transaction.datetime_approved) - new Date(r.datetime_requested);
          approvalTimes.push(diff / 60000);
        }
        if (r.feedback?.length > 0) {
          r.feedback.forEach(f => ratings.push(f.rating));
        }
      });

      const avgApprovalTime = approvalTimes.length > 0 
        ? (approvalTimes.reduce((a,b) => a+b, 0) / approvalTimes.length).toFixed(1)
        : "N/A";

      const avgRating = ratings.length > 0 
        ? (ratings.reduce((a,b) => a+b, 0) / ratings.length).toFixed(1)
        : "No feedback";

      const queueCounts = {};
      queue?.forEach(q => {
        const status = q.queue_status || "Unknown";
        queueCounts[status] = (queueCounts[status] || 0) + 1;
      });

      setPreviewData({
        title: name,
        period: `${dateRange}${year ? " " + year : ""}`,
        type,
        generatedBy,
        generatedOn: currentDate,
        totalRequests,
        totalPages,
        totalTokens,
        avgTokensPerPage,
        colorPrints,
        grayscalePrints,
        pagesOverTime,
        tokensPerUser: Object.fromEntries(
          Object.entries(tokensPerUser).sort(([,a], [,b]) => b - a).slice(0, 10)
        ),
        statusCounts,
        printerUsage,
        peakHours: Object.fromEntries(Object.entries(peakHours).sort((a,b) => b[1] - a[1])),
        avgApprovalTime,
        avgRating,
        staffPerformance: Object.fromEntries(
          Object.entries(staffPerformance).sort(([,a], [,b]) => b - a)
        ),
        queueCounts,
        totalQueue: queue?.length || 0,
      });

    } catch (err) {
      console.error("Error:", err);
      alert("Failed to generate report preview.");
      setPreviewData(null);
    }
  }

  // === UPDATED: Save Logic with optional Download ===
  async function handleSaveReport(pdfBlob, reportTitle, shouldDownload = false) {
    if (!previewData) return;
    setIsSaving(true);

    try {
      // 1. Upload File
      const timestamp = Date.now();
      const sanitizedTitle = reportTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const fileName = `reports/${timestamp}_${sanitizedTitle}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from("reports")
        .upload(fileName, pdfBlob);

      if (uploadError) throw uploadError;

      // 2. Insert Record
      const { data: insertedReport, error: dbError } = await supabase
        .from("report")
        .insert([{
          name: reportTitle,
          type: previewData.type,
          date_range: previewData.period,
          generated_by: previewData.generatedBy,
          file_path: fileName
        }])
        .select()
        .single();

      if (dbError) throw dbError;

      // 3. Update Local State
      setReports([
        {
          id: insertedReport.id,
          name: insertedReport.name,
          type: insertedReport.type,
          dateRange: insertedReport.date_range,
          generatedBy: insertedReport.generated_by,
          file_path: insertedReport.file_path,
        },
        ...reports,
      ]);

      // 4. Handle Download if requested
      if (shouldDownload) {
        const url = window.URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportTitle}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }

      alert("Report saved successfully!");
      setPreviewData(null); // Close modal

    } catch (error) {
      console.error("Error saving report:", error);
      alert("Failed to save report: " + error.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(report) {
    if (!window.confirm(`Delete "${report.name}"?`)) return;

    const { error: dbError } = await supabase
      .from("report")
      .delete()
      .eq("id", report.id);  

    if (dbError) {
      console.error("Error deleting report:", dbError.message);
      alert("Failed to delete report record.");
      return;
    }

    if (report.file_path) {
      const { error: storageError } = await supabase.storage
        .from("reports")
        .remove([report.file_path]);

      if (storageError) console.error("Error deleting file from storage:", storageError);
    }

    fetchReports();
  }

  return (
    <div className="fade-in flex h-screen bg-sky-100 overflow-hidden">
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
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6 truncate">Usage & Activity</h1>

        <div className="flex flex-col gap-6">
          <GenerateReportCard onGenerate={handleGenerate} />
          {loading ? (
            <div className="bg-white rounded-3xl p-6 shadow-md">
              <p className="text-gray-500 text-center">Loading reports...</p>
            </div>
          ) : (
            <GeneratedReportsTable reports={reports} onDelete={handleDelete} />
          )}
        </div>
      </main>

      {/* Pass handleSaveReport and isSaving state */}
      {previewData && (
        <ReportPreview
          data={previewData}
          onClose={() => setPreviewData(null)}
          onSave={handleSaveReport}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}

export default Usage;