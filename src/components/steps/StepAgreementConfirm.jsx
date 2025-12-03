import React, { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";

const StepAgreementConfirm = ({ onBack, onFinish, data, student, setStudent }) => {
  const [agreed, setAgreed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // Get real user session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
  }, []);

  if (!data || !data.file) {
    return (
      <div className="p-6 bg-white rounded-2xl shadow-md max-w-5xl mx-auto text-center">
        <p className="text-red-600 font-bold mb-4">Error: Missing file data.</p>
        <button onClick={onBack} className="px-6 py-2 bg-gray-300 rounded-lg">Back</button>
      </div>
    );
  }

  const handleSubmitPrint = async () => {
    if (!agreed) return alert("You must agree to continue.");
    if (!user || !student || !data?.file) {
      setError("Missing user or file data.");
      return;
    }

    setProcessing(true);
    setError(null);

    const originalFilename = data.file.name;
    const uniqueFilename = `${Date.now()}-${originalFilename}`;
    const filePath = `${user.id}/${uniqueFilename}`;
    
    // Calculate final counts
    const copies = parseInt(data.copies || 1, 10);
    const pagesToPrintCount = (data.selectedPages && data.selectedPages.length) 
      ? data.selectedPages.length 
      : parseInt(data.totalPages || 1, 10);
      
    const tokensUsed = data.tokensUsed;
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

      // 2. Get Public/Signed URL
      const { data: signedUrlData } = await supabase.storage
        .from("print-files")
        .createSignedUrl(filePath, 60 * 60 * 24 * 7); // 1 week validity
      
      const fileUrl = signedUrlData?.signedUrl || null;

      // 3. Prepare Payload
      const rpcPayload = {
        p_student_id: user.id,
        p_file_name: uniqueFilename,
        p_file_url: fileUrl,
        p_num_pages: pagesToPrintCount,
        p_copies: copies,
        p_color_mode: data.colorMode === "Colored" ? "Colored" : "Grayscale",
        p_paper_size: data.paperSize || "Letter",
        p_page_range: data.printRange || (data.selectedPages?.join(",") || "All"),
        p_printer_id: printerIdToSave,
        p_is_image: !!data.isImagePrint,
        // ✅ FIX: Directly use the date calculated in the Configure Step
        // This will be ISO timestamp for "Now", or YYYY-MM-DD for "Later"
        p_scheduled_date: data.printDate 
      };

      console.log("🚀 Submitting Payload:", rpcPayload);

      // 4. Call RPC
      const { error: rpcError } = await supabase.rpc("submit_print_request", rpcPayload);

      if (rpcError) {
        console.warn("RPC Failed, attempting fallback...", rpcError);
        
        // --- FALLBACK LOGIC ---
        const { error: deductError } = await supabase
          .from("student")
          .update({ token_balance: Number(student.token_balance) - tokensUsed })
          .eq("user_id", user.id);
        
        if (deductError) throw new Error("Failed to deduct tokens.");

        const { data: newReq, error: reqError } = await supabase
          .from("print_request")
          .insert({
            student_id: user.id,
            file_name: uniqueFilename,
            file_url: fileUrl,
            num_pages: pagesToPrintCount,
            num_copies: copies,
            print_type: data.colorMode === "Colored" ? "Color" : "Grayscale",
            paper_size: data.paperSize,
            page_range: rpcPayload.p_page_range,
            printer_id: printerIdToSave,
            datetime_scheduled: rpcPayload.p_scheduled_date, // Uses the same fixed date
            status: "Pending", 
            remarks: "Manual Fallback Submission"
          })
          .select()
          .single();

        if (reqError) throw reqError;

        await supabase.from("print_transaction").insert({
          request_id: newReq.request_id,
          tokens_deducted: tokensUsed,
          status: "Pending"
        });
      }

      alert("Print request submitted! Please wait for admin approval.");

      // Refresh balance
      const { data: updatedStudent } = await supabase
        .from("student")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (updatedStudent) setStudent(updatedStudent);
      
      setProcessing(false);
      onFinish();

    } catch (err) {
      console.error("Submission Error:", err);
      setError(err.message || "An unexpected error occurred.");
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 bg-white rounded-2xl shadow-md max-w-5xl mx-auto space-y-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-800 border-b pb-2">
        Printing Agreement & Confirmation
      </h2>

      <div className="max-h-[60vh] overflow-y-auto p-4 bg-gray-50 rounded-lg text-gray-700 space-y-3 text-sm leading-relaxed">
        <h3 className="font-semibold text-lg text-sky-700">Lab Printing Policies</h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Check your file carefully before submitting. No refunds for user errors.</li>
          <li>Rates: B&W 1 token/page, Color 10 tokens/page.</li>
          <li>Once submitted, your request will be <strong>Pending</strong> until approved by an Admin.</li>
          <li>Approved files will be added to the queue automatically.</li>
        </ul>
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
          I agree to the printing policies and confirm my file is ready.
        </label>
      </div>

      {error && <p className="text-red-600 text-sm font-semibold">{error}</p>}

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
          {processing ? "Submitting..." : "Submit Request"}
        </button>
      </div>
    </div>
  );
};

export default StepAgreementConfirm;