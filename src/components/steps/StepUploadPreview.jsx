import React, { useState } from "react";
import { Document, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const StepUploadPreview = ({ onNext }) => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(null); // null = not loaded
  const [classification, setClassification] = useState("");
  const [isImagePrint, setIsImagePrint] = useState(false);

  const handleFileChange = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setTotalPages(null);
    setClassification("Analyzing...");
    setIsImagePrint(false);

    const isImage = selected.type.startsWith("image/");

    if (isImage) {
      setTotalPages(1);
      setIsImagePrint(true);
      setClassification("Image Printing");
      return;
    }

    if (selected.type === "application/pdf" || selected.name.toLowerCase().endsWith(".pdf")) {
      try {
        const loadingTask = pdfjs.getDocument(URL.createObjectURL(selected));
        const pdf = await loadingTask.promise;
        const pages = pdf.numPages;

        setTotalPages(pages);
        setIsImagePrint(false);
        setClassification(pages === 1 ? "Single-page PDF" : "PDF Document");

        // Optional: Smart image detection (if first page has no text)
        try {
          const page = await pdf.getPage(1);
          const textContent = await page.getTextContent();
          const hasText = textContent.items.length > 5; // arbitrary threshold
          if (!hasText && pages <= 3) {
            setIsImagePrint(true);
            setClassification("Image-heavy PDF (Treated as Image Print)");
          }
        } catch (e) {
          // ignore text extraction errors
        }
      } catch (err) {
        console.warn("PDF failed to load:", err);
        setTotalPages(1);
        setClassification("PDF (Failed to read)");
      }
    } else {
      setTotalPages(1);
      setClassification("Unsupported file type");
    }
  };

  const handleNext = () => {
    if (!file || totalPages === null) {
      alert("Please wait for file analysis to complete.");
      return;
    }

    onNext({
      file,
      previewUrl,
      totalPages,
      isImagePrint,
      classification,
    });
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-md p-4 sm:p-6">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-2xl z-20">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      <h2 className="text-xl sm:text-2xl font-semibold text-sky-700 mb-6">
        Upload and Preview File
      </h2>

      <div className="flex flex-col items-center border-2 border-dashed border-sky-300 rounded-xl p-16 hover:bg-sky-50 transition">
        <input
          id="fileUpload"
          type="file"
          accept="application/pdf,image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <label
          htmlFor="fileUpload"
          className="cursor-pointer bg-[#1F6D8B] hover:bg-sky-600 text-white px-6 py-3 rounded-lg font-medium transition"
        >
          Choose File
        </label>

        {file && (
          <div className="mt-4 text-center space-y-1">
            <p className="text-gray-700">
              <strong>{file.name}</strong>
            </p>
            {totalPages !== null ? (
              <>
                <p className="text-sm font-medium text-sky-600">
                  {classification}
                </p>
                <p className="text-sm text-gray-600">
                  Pages: {totalPages} {isImagePrint && "→ Image Print"}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-500">Analyzing file...</p>
            )}
          </div>
        )}
      </div>

      {previewUrl && (
        <div className="mt-6 border rounded-lg overflow-hidden shadow-sm">
          {file.type.startsWith("image/") ? (
            <img src={previewUrl} alt="Preview" className="w-full max-h-96 object-contain" />
          ) : (
            <iframe src={previewUrl} title="PDF Preview" className="w-full h-96" />
          )}
        </div>
      )}

      <div className="flex justify-end mt-8">
        <button
          onClick={handleNext}
          disabled={!file || totalPages === null}
          className={`px-8 py-3 rounded-lg font-medium transition ${
            file && totalPages !== null
              ? "bg-sky-600 text-white hover:bg-sky-700"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

export default StepUploadPreview;