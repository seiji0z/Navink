import React, { useState, useRef, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";

// Load PDF.js worker from the unpkg CDN
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// ✅ HELPER: Check if URL looks like an image
const isImageFile = (url) => {
  if (!url) return false;
  // Remove query params (e.g., ?token=...) to get clean extension
  const cleanUrl = url.split("?")[0].toLowerCase();
  return /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/.test(cleanUrl);
};

function DocumentPreviewCard({ previewUrl }) {
  const [numPages, setNumPages] = useState(null);
  const containerRef = useRef(null);
  const [pageWidth, setPageWidth] = useState(400);

  // ✅ Check file type
  const isImage = isImageFile(previewUrl);

  useEffect(() => {
    // Only add resize listener if it's a PDF (Images handle width via CSS)
    if (isImage) return;

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      // Leave some padding; clamp width for readability
      const computed = Math.max(260, Math.min(w - 24, 480));
      setPageWidth(computed);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isImage]);

  function onDocumentLoadSuccess({ numPages: nextNumPages }) {
    setNumPages(nextNumPages);
  }

  const pageNumbers = Array.from(new Array(numPages || 0), (el, index) => index + 1);

  return (
    <div className="bg-gray-50 rounded-2xl p-5">
      <h3 className="font-semibold text-gray-700 mb-3">Document Preview</h3>
      
      {/* Container with fixed height and scroll */}
      <div ref={containerRef} className="bg-white rounded-lg border overflow-y-auto max-h-[65vh] min-h-[300px] flex justify-center">
        {previewUrl ? (
          // ✅ CONDITIONAL RENDERING
          isImage ? (
            // --- IMAGE VIEW ---
            <div className="p-4 flex flex-col items-center justify-center w-full">
              <img 
                src={previewUrl} 
                alt="Document Preview" 
                className="max-w-full h-auto rounded shadow-sm object-contain"
                style={{ maxHeight: '60vh' }}
              />
              <p className="text-sm text-gray-500 mt-2">Image Preview</p>
            </div>
          ) : (
            // --- PDF VIEW ---
            <Document
              file={previewUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={
                <div className="flex items-center justify-center h-full text-gray-500 py-10">
                  Loading PDF...
                </div>
              }
              error={
                <div className="flex items-center justify-center h-full text-red-500 py-10">
                  Failed to load document.
                </div>
              }
            >
              {pageNumbers.map((pageNumber) => (
                <div
                  key={`page_${pageNumber}`}
                  className="flex flex-col items-center py-4 border-b last:border-b-0"
                >
                  <Page
                    pageNumber={pageNumber}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    width={pageWidth}
                  />
                  <p className="text-sm text-gray-500 mt-2">
                    Page {pageNumber} of {numPages}
                  </p>
                </div>
              ))}
            </Document>
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Preview not available
          </div>
        )}
      </div>
    </div>
  );
}

export default DocumentPreviewCard;