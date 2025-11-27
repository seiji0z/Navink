import React, { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";

const StepAgreementConfirm = ({ onBack, onFinish, data, user: propUser, student, setStudent }) => {
  const [agreed, setAgreed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // GET REAL USER FROM SUPABASE — NEVER TRUST PROP
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener?.subscription?.unsubscribe();
  }, []);

  const safeIsoOrNull = (d) => {
    if (!d) return null;
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
  };

  // Check for data and data.file to prevent TypeError
  if (!data || !data.file) {
    return (
      <div className="p-4 sm:p-6 bg-white rounded-2xl shadow-md max-w-5xl mx-auto space-y-6">
        <p className="text-red-600 font-bold text-center">Error: No file data available. Please go back to upload step.</p>
        <button
          onClick={onBack}
          className="w-full sm:w-auto px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 transition"
        >
          Back
        </button>
      </div>
    );
  }

const handleSubmitPrint = async () => {
    if (!agreed) return alert("You must agree to continue.");
    // Ensure we have the basic data needed
    if (!user || !student || !data?.file) {
      setError("Missing user, student, or file data.");
      return;
    }

    setProcessing(true);
    setError(null);

    const originalFilename = data.file.name;
    const uniqueFilename = `${Date.now()}-${originalFilename}`;
    const filePath = `${user.id}/${uniqueFilename}`;

    const copies = parseInt(data.copies || 1, 10);
    const totalPages =
      (data.selectedPages && data.selectedPages.length) ||
      parseInt(data.totalPages || 1, 10);
    const tokensUsed = data.tokensUsed;

    // Check printer ID early
    const printerIdToSave = data.selectedPrinterId ? parseInt(data.selectedPrinterId) : null;

    if (Number(student.token_balance) < tokensUsed) {
      setError("Insufficient tokens to proceed.");
      setProcessing(false);
      return;
    }

    try {
      // 1. Upload file
      const { error: uploadError } = await supabase.storage
        .from("print-files")
        .upload(filePath, data.file, { upsert: false });
      if (uploadError) throw uploadError;

      // 2. Create signed URL
      const { data: signedUrlData, error: signError } = await supabase.storage
        .from("print-files")
        .createSignedUrl(filePath, 60 * 60); // 1 hour validity
        
      if (signError) console.warn("Signed URL error:", signError);
      
      // ✅ FIX 1: Correct property name (signedUrl)
      const fileUrl = signedUrlData?.signedUrl || null;

      // ---------------------------------------------------------
      // 🔍 DEBUGGING
      // ---------------------------------------------------------
      const rpcPayload = {
        p_student_id: user.id,
        p_file_name: uniqueFilename,
        p_file_url: fileUrl,
        p_num_copies: copies,
        p_color_mode: data.colorMode === "Colored" ? "Color" : "Grayscale",
        p_paper_size: data.paperSize || null,
        p_num_pages: totalPages,
        p_page_range: data.printRange || (data.selectedPages?.join(",") || "All"),
        p_print_later: data.printOption === "later",
        p_scheduled_date: data.printOption === "later" ? `${data.printDate} 00:00:00` : null,
        p_is_image_print: !!data.isImagePrint,
        // ✅ FIX 2: Sending the printer ID correctly
        p_printer_id: printerIdToSave
      };

      console.group("🚀 SUBMIT PRINT REQUEST");
      console.log("Payload:", rpcPayload);
      console.groupEnd();

      // 3. CALL THE RPC
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        "submit_print_request_and_enqueue", 
        rpcPayload
      );

      if (rpcError) {
        // If RPC fails (e.g. Recursion error), we handle it here
        console.warn("RPC Failed:", rpcError);
        console.log("Attempting Manual Fallback...");

        // --- FALLBACK LOGIC ---
        
        // A. Check Balance Again
        const { data: studentBalance, error: balanceError } = await supabase
          .from("student")
          .select("token_balance")
          .eq("user_id", user.id)
          .single();

        if (balanceError || Number(studentBalance.token_balance) < tokensUsed) {
          throw new Error("Insufficient tokens or unable to verify balance.");
        }

        const { data: newRequest, error: insertError } = await supabase
          .from("print_request")
          .insert({
            student_id: user.id,
            file_name: uniqueFilename,
            file_url: fileUrl,
            paper_size: data.paperSize || null,
            num_pages: totalPages,
            num_copies: copies,
            print_type: data.colorMode === "Colored" ? "Color" : "Grayscale",
            datetime_scheduled: data.printOption === "later" ? data.printDate : null,
            page_range: data.printRange || "All",
            printer_id: printerIdToSave, // <--- SAVING PRINTER ID
            // status: "Pending" // <--- REMOVED THIS LINE
          })
          .select()
          .single();

        if (insertError) throw insertError;

        // C. Deduct Tokens
        await supabase
          .from("student")
          .update({ token_balance: studentBalance.token_balance - tokensUsed })
          .eq("user_id", user.id);

        // D. Create Transaction Record
        await supabase
          .from("print_transaction")
          .insert({
            request_id: newRequest.request_id,
            tokens_deducted: tokensUsed,
            status: "Pending",
          });

        // E. Add to Queue
        const { error: queueError } = await supabase
          .from("print_queue")
          .insert({
            request_id: newRequest.request_id,
            queue_position: null,
            queue_status: "Waiting",
          });

        if (queueError) console.warn("Queue Insert Failed:", queueError);
      }

      alert("Print request submitted successfully!");

      // Refresh student balance
      const { data: updatedStudent } = await supabase
        .from("student")
        .select("*")
        .eq("user_id", user.id)
        .single();

      setStudent(updatedStudent);
      setProcessing(false);
      onFinish();

    } catch (err) {
      console.error("Submission Critical Error:", err);
      setError(err.message || "Failed to submit print request.");
      setProcessing(false);
    }
  };
  return (
    <div className="p-4 sm:p-6 bg-white rounded-2xl shadow-md max-w-5xl mx-auto space-y-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-800 border-b pb-2">
        Printing Agreement & Confirmation
      </h2>

      <div className="max-h-[60vh] overflow-y-auto p-4 bg-gray-50 rounded-lg text-gray-700 space-y-3 text-sm leading-relaxed">
        <h3 className="font-semibold text-lg text-sky-700">
          Computer Laboratories Printing Policies
        </h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Printing available at Knowledge Center (BYOD Lab) and Custodian’s Office (D521).</li>
          <li>Students must bring their own paper for pickup.</li>
          <li>Each student has 500 tokens per semester (non-transferable).</li>
          <li>Rates: B&W 1/page, Color 10/page, B&W image 10/page, Color image 15/page.</li>
          <li>Only academic-related materials may be printed.</li>
          <li>Misuse of tokens or dishonesty leads to revocation and disciplinary action.</li>
          <li>All print requests are logged for transparency and compliance.</li>
        </ul>
        <p className="mt-4 italic text-gray-600">
          By proceeding, you confirm compliance with the Data Privacy Act (RA 10173) and affirm that
          the printed material is academic in nature.
        </p>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <input
          type="checkbox"
          id="agree"
          checked={agreed}
          onChange={() => setAgreed(!agreed)}
          className="w-5 h-5 accent-sky-600"
        />
        <label htmlFor="agree" className="text-gray-700 text-sm">
          I have read and agree to the Computer Laboratories Printing Policies and Terms.
        </label>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="flex flex-col sm:flex-row justify-between gap-3 mt-6">
        <button
          onClick={onBack}
          className="w-full sm:w-auto px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 transition"
        >
          Back
        </button>

        <button
          onClick={handleSubmitPrint}
          disabled={!agreed || processing}
          className={`w-full sm:w-auto px-6 py-2 rounded-lg text-white transition ${
            agreed ? "bg-sky-600 hover:bg-sky-700" : "bg-gray-400 cursor-not-allowed"
          }`}
        >
          {processing ? "Submitting..." : "Proceed to Print"}
        </button>
      </div>
    </div>
  );
};

export default StepAgreementConfirm;