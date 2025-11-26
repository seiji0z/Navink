import React, { useEffect, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { supabase } from "../../supabaseClient";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const StepReviewConfirm = ({ onBack, onNext, data, user, student: initialStudent }) => {
  const [student, setStudent] = useState(initialStudent);
  const [tokensUsed, setTokensUsed] = useState(0);
  const [calculating, setCalculating] = useState(true);
  const [error, setError] = useState(null);

  // Always keep student record fresh
  useEffect(() => {
    const fetchStudent = async () => {
      if (!user) return;
      const { data: stud, error } = await supabase
        .from("student")
        .select("token_balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) console.warn("Failed to fetch student balance:", error);
      else setStudent(stud);
    };
    fetchStudent();
  }, [user]);

  // === CALL BACKEND TO CALCULATE TOKENS ===
  useEffect(() => {
    const calculateTokens = async () => {
      if (!data) {
        setTokensUsed(0);
        setCalculating(false);
        return;
      }

      const copies = parseInt(data.copies || 1, 10);
      const pagesToPrint =
        (data.selectedPages?.length) ||
        parseInt(data.totalPages || 1, 10);

      setCalculating(true);

      const { data: cost, error } = await supabase.rpc("calculate_print_tokens", {
        p_is_image: !!data.isImagePrint,
        p_color_mode: data.colorMode || "Black & White",
        p_num_pages: pagesToPrint,
        p_num_copies: copies,
      });

      if (error) {
        console.warn("Token calculation failed:", error);
        setTokensUsed(0);
        setError("Could not calculate token cost.");
      } else {
        setTokensUsed(cost || 0);
      }
      setCalculating(false);
    };

    calculateTokens();
  }, [data]);

  const currentBalance = student?.token_balance != null ? Number(student.token_balance) : null;
  const remainingTokens = currentBalance !== null ? currentBalance - tokensUsed : null;
  const hasEnoughTokens = remainingTokens !== null && remainingTokens >= 0;

  const handleNext = () => {
    setError(null);

    if (!user) return setError("You must be logged in.");
    if (!data?.file) return setError("Missing file.");
    if (!student) return setError("Student record not found.");
    if (tokensUsed <= 0) return setError("Token calculation failed.");
    if (!hasEnoughTokens) return setError("Insufficient tokens. Please top up your balance.");

    onNext({
      ...data,
      tokensUsed,        // now from backend
      student,
    });
  };

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 border-b pb-3 mb-6">
        Review & Confirm Print Request
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Summary */}
        <div className="space-y-4 text-gray-700">
          <div className="bg-gray-50 rounded-lg p-5 space-y-3">
            <p><strong>File:</strong> <span className="font-medium truncate block">{data?.file?.name || "—"}</span></p>
            <p><strong>Copies:</strong> {data.copies || 1}</p>
            <p><strong>Pages to Print:</strong> {(data.selectedPages?.length) || data.totalPages || 1}</p>
            <p><strong>Paper Size:</strong> {data.paperSize || "Default"}</p>
            <p><strong>Color Mode:</strong> {data.colorMode || "Black & White"}</p>
            <p>
              <strong>Type:</strong>{" "}
              {data.isImagePrint ? (
                <span className="text-orange-600 font-medium">Image Print</span>
              ) : (
                <span className="text-green-700">Standard Document</span>
              )}
            </p>
            <p><strong>Range:</strong> {data.printRange || "All Pages"}</p>
            <p>
              <strong>Print Time:</strong>{" "}
              {data.printOption === "later" ? `Scheduled: ${data.printDate || "—"}` : "Print Now"}
            </p>
          </div>

          <hr className="border-gray-300" />

          <div className="space-y-3 text-lg">
            <div className="flex justify-between">
              <span className="font-medium">Tokens Required:</span>
              <span className="font-bold text-sky-600">
                {calculating ? "Calculating..." : `${tokensUsed} tokens`}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="font-medium">Current Balance:</span>
              <span className="font-semibold">
                {currentBalance !== null ? currentBalance.toFixed(2) : "—"}
              </span>
            </div>

            <div className="flex justify-between text-xl font-bold">
              <span>Remaining After Print:</span>
              <span className={remainingTokens !== null && remainingTokens < 0 ? "text-red-600" : "text-green-600"}>
                {remainingTokens !== null
                  ? remainingTokens >= 0
                    ? remainingTokens.toFixed(2)
                    : "Insufficient"
                  : "—"}
              </span>
            </div>
          </div>

          {error && <p className="text-red-600 font-medium bg-red-50 p-3 rounded-lg">{error}</p>}
        </div>

        {/* Right: Preview */}
        <div className="border-2 border-gray-200 rounded-xl bg-gray-50 p-4 h-96 overflow-y-auto">
          {data.previewUrl ? (
            data.file?.type?.startsWith("image/") ? (
              <div className="flex flex-col items-center">
                <img
                  src={data.previewUrl}
                  alt="Image preview"
                  className={`max-w-full max-h-80 object-contain rounded-lg shadow-md ${
                    data.colorMode === "Black & White" ? "grayscale" : ""
                  }`}
                />
                <p className="mt-3 text-sm text-gray-500">Image • {data.copies} {data.copies > 1 ? "copies" : "copy"}</p>
              </div>
            ) : (
              <Document file={data.previewUrl} loading="Loading PDF...">
                {(data.selectedPages?.length ? data.selectedPages : Array.from(
                  { length: data.totalPages || 1 },
                  (_, i) => i + 1
                )).map((pageNum) => (
                  <div key={pageNum} className="mb-6 pb-4 border-b last:border-0">
                    <p className="text-xs text-gray-500 mb-2">Page {pageNum}</p>
                    <Page
                      pageNumber={pageNum}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      width={340}
                      className={data.colorMode === "Black & White" ? "grayscale" : ""}
                    />
                  </div>
                ))}
              </Document>
            )
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              No preview available
            </div>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-10">
        <button
          onClick={onBack}
          className="px-8 py-3 rounded-lg bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium transition"
        >
          ← Back
        </button>

        <button
          onClick={handleNext}
          disabled={calculating || !hasEnoughTokens || !!error}
          className={`px-10 py-3 rounded-lg font-bold text-white transition ${
            calculating || !hasEnoughTokens
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 shadow-lg"
          }`}
        >
          {calculating ? "Calculating..." : "Confirm & Submit Print Request"}
        </button>
      </div>
    </div>
  );
};

export default StepReviewConfirm;