import React, { useState, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { supabase } from "../../supabaseClient";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const StepConfigurePrint = ({ onNext, onBack, data }) => {
  const [copies, setCopies] = useState(1);
  const [paperSize, setPaperSize] = useState("Short 8.5 x 11");
  const [colorMode, setColorMode] = useState("Black & White");
  const [printRangeOption, setPrintRangeOption] = useState("All Pages");
  const [customRange, setCustomRange] = useState("");
  const [printOption, setPrintOption] = useState("now");
  const [printDate, setPrintDate] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [rangeError, setRangeError] = useState("");
  const [selectedPages, setSelectedPages] = useState([]);
  const [tokenCost, setTokenCost] = useState(0);
  const [calculating, setCalculating] = useState(false);

  // Initialize from previous step
  useEffect(() => {
    if (data) {
      setTotalPages(data.totalPages || 1);
      setPreviewUrl(data.previewUrl);
      const allPages = Array.from({ length: data.totalPages || 1 }, (_, i) => i + 1);
      setSelectedPages(allPages);
    }
  }, [data]);

  // Page range parser & validator
  const parseRange = (rangeStr) => {
    const pages = new Set();
    const parts = rangeStr.split(",").map(r => r.trim());
    for (let part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(Number);
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = Math.max(1, start); i <= Math.min(end, totalPages); i++) {
            pages.add(i);
          }
        }
      } else {
        const page = Number(part);
        if (!isNaN(page) && page >= 1 && page <= totalPages) {
          pages.add(page);
        }
      }
    }
    return [...pages].sort((a, b) => a - b);
  };

  const validateRange = (rangeStr) => {
    if (!rangeStr.trim()) return false;
    const pages = parseRange(rangeStr);
    return pages.length > 0;
  };

  // Update selected pages when range changes
  useEffect(() => {
    if (printRangeOption === "All Pages") {
      setSelectedPages(Array.from({ length: totalPages }, (_, i) => i + 1));
      setRangeError("");
    } else if (printRangeOption === "Select Pages" && customRange) {
      if (validateRange(customRange)) {
        setSelectedPages(parseRange(customRange));
        setRangeError("");
      } else {
        setRangeError(`Invalid range. Use format: 1-5, 8, 10 (max ${totalPages})`);
      }
    }
  }, [customRange, printRangeOption, totalPages]);

  // Call Backend for Token Cost
  useEffect(() => {
    const calculateTokenCost = async () => {
      if (!data || selectedPages.length === 0 || copies < 1) {
        setTokenCost(0);
        return;
      }

      setCalculating(true);

      const { data: cost, error } = await supabase.rpc("calculate_print_tokens", {
        p_is_image: !!data.isImagePrint,
        p_color_mode: colorMode,
        p_num_pages: selectedPages.length,
        p_num_copies: copies,
      });

      if (error) {
        console.warn("Token calculation failed:", error);
        setTokenCost(0);
      } else {
        setTokenCost(cost || 0);
      }

      setCalculating(false);
    };

    calculateTokenCost();
  }, [copies, colorMode, selectedPages.length, data?.isImagePrint]);

  const handleNext = () => {
    if (printRangeOption === "Select Pages" && !validateRange(customRange)) {
      setRangeError("Please enter a valid page range.");
      return;
    }

    // ✅ FIX: Determine the exact date string
    // If "now", generate current ISO timestamp. If "later", use selected date.
    let finalScheduledDate;
    if (printOption === "now") {
      finalScheduledDate = new Date().toISOString(); // e.g. "2023-10-27T14:30:00.000Z"
    } else {
      finalScheduledDate = printDate; // e.g. "2023-10-28"
    }

    onNext({
      ...data,
      copies,
      paperSize,
      colorMode,
      printRange: printRangeOption === "All Pages" ? "All Pages" : customRange,
      printOption,
      printDate: finalScheduledDate, // This now always contains a value
      selectedPages,
      tokenCost, 
    });
  };

  return (
    <div className="p-4 sm:p-6 bg-white rounded-2xl shadow-md max-w-4xl mx-auto space-y-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-800 border-b pb-2">
        Configure Print Settings
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Settings */}
        <div className="space-y-5">
          {/* Copies */}
          <div>
            <label className="block font-medium text-gray-700">Copies</label>
            <input
              type="number"
              min="1"
              value={copies}
              onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Paper Size */}
          <div>
            <label className="block font-medium text-gray-700">Paper Size</label>
            <select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value)}
              className="w-full mt-1 p-3 border rounded-lg"
            >
              <option>Short 8.5 x 11</option>
              <option>Long 8.5 x 13</option>
              <option>A4</option>
            </select>
          </div>

          {/* Color Mode */}
          <div>
            <label className="block font-medium text-gray-700">Color Mode</label>
            <select
              value={colorMode}
              onChange={(e) => setColorMode(e.target.value)}
              className="w-full mt-1 p-3 border rounded-lg"
            >
              <option>Black & White</option>
              <option>Colored</option>
            </select>
          </div>

          {/* Page Range (Only show for Documents/PDFs) */}
          {!data?.isImagePrint && (
            <div>
              <label className="block font-medium text-gray-700">
                Print Range ({totalPages} pages total)
              </label>
              <div className="flex gap-6 mt-2">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={printRangeOption === "All Pages"}
                    onChange={() => setPrintRangeOption("All Pages")}
                  />
                  <span>All Pages</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={printRangeOption === "Select Pages"}
                    onChange={() => setPrintRangeOption("Select Pages")}
                  />
                  <span>Select Pages</span>
                </label>
              </div>

              {printRangeOption === "Select Pages" && (
                <div className="mt-3">
                  <input
                    type="text"
                    placeholder="e.g. 1-5, 8, 10-12"
                    value={customRange}
                    onChange={(e) => setCustomRange(e.target.value)}
                    className="w-full p-3 border rounded-lg"
                  />
                  {rangeError && <p className="text-red-500 text-sm mt-1">{rangeError}</p>}
                </div>
              )}
            </div>
          )}

          {/* Print Date */}
          <div>
            <label className="block font-medium text-gray-700">When to Print</label>
            <div className="flex gap-6 mt-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={printOption === "now"}
                  onChange={() => setPrintOption("now")}
                />
                <span>Print Now</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={printOption === "later"}
                  onChange={() => setPrintOption("later")}
                />
                <span>Schedule Later</span>
              </label>
            </div>
            {printOption === "later" && (
              <input
                type="date"
                value={printDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setPrintDate(e.target.value)}
                className="w-full mt-3 p-3 border rounded-lg"
              />
            )}
          </div>

          {/* Token Cost */}
          <div className="pt-4 border-t">
            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-700">Estimated Token Cost:</span>
              <div className="text-2xl font-bold text-sky-600">
                {calculating ? "..." : tokenCost > 0 ? `${tokenCost} tokens` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Preview */}
        <div>
          <div className="border rounded-xl bg-gray-50 p-4 h-96 overflow-y-auto scrollbar-thin">
            {previewUrl ? (
              data.isImagePrint ? (
                <div className="flex flex-col items-center">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className={`max-w-full h-auto rounded-lg shadow-sm ${
                      colorMode === "Black & White" ? "grayscale" : ""
                    }`}
                  />
                  <p className="mt-4 text-sm text-gray-500">Image Preview</p>
                </div>
              ) : (
                <Document file={previewUrl} loading="Loading preview...">
                  {selectedPages.map((pageNum) => (
                    <div key={pageNum} className="mb-6 pb-4 border-b last:border-0">
                      <p className="text-xs text-gray-500 mb-2">Page {pageNum}</p>
                      <Page
                        pageNumber={pageNum}
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                        width={320}
                        className={colorMode === "Black & White" ? "grayscale" : ""}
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
      </div>

      {/* Buttons */}
      <div className="flex justify-between mt-8">
        <button
          onClick={onBack}
          className="px-6 py-3 rounded-lg bg-gray-300 hover:bg-gray-400 transition"
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={rangeError !== ""}
          className="px-8 py-3 rounded-lg bg-[#1F6D8B] hover:bg-sky-600 text-white font-medium transition disabled:opacity-50"
        >
          Review & Confirm →
        </button>
      </div>
    </div>
  );
};

export default StepConfigurePrint;