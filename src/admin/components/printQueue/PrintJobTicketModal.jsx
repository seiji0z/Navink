import React from "react";

const PrintJobTicketModal = ({ job, onClose, onProceed, loading }) => {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up">
        
        {/* Header */}
        <div className="bg-[#1F6D8B] px-6 py-4">
          <h2 className="text-white text-lg font-bold flex items-center gap-2">
            🖨️ Print Job Instructions
          </h2>
          <p className="text-sky-100 text-xs">
            Review these settings before opening the print dialog.
          </p>
        </div>

        {/* The "Ticket" Details */}
        <div className="p-6 space-y-4">
          
          {/* Target Printer */}
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Target Printer</span>
            <div className="text-lg font-bold text-gray-800">{job.printer_name || "Any Available"}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Copies */}
            <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
              <span className="text-xs font-bold text-blue-600 uppercase">Copies</span>
              <div className="text-3xl font-bold text-gray-800">{job.num_copies || 1}</div>
            </div>

            {/* Color Mode */}
            <div className={`p-3 border rounded-lg ${
              job.print_type === 'Color' 
                ? 'bg-purple-50 border-purple-100' 
                : 'bg-gray-100 border-gray-200'
            }`}>
              <span className={`text-xs font-bold uppercase ${
                 job.print_type === 'Color' ? 'text-purple-600' : 'text-gray-600'
              }`}>
                Color Mode
              </span>
              <div className="text-xl font-bold text-gray-800">
                {job.print_type || "Grayscale"}
              </div>
            </div>
          </div>

          {/* Paper Size & Range */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-600 font-medium">Paper Size:</span>
              <span className="font-bold text-red-600">{job.paper_size || "Letter"}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-600 font-medium">Page Range:</span>
              <span className="font-bold text-gray-800">{job.page_range || "All"}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-600 font-medium">File Name:</span>
              <span className="text-gray-800 truncate max-w-[200px]">{job.file_name}</span>
            </div>
          </div>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-xs text-yellow-800">
            <strong>Action:</strong> Clicking "Print" will open the file in a new tab. Use <strong>Ctrl+P</strong> and apply the settings above manually.
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 px-6 py-4 flex justify-between items-center">
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-800 font-medium text-sm"
            disabled={loading}
          >
            Cancel
          </button>
          
          <button
            onClick={onProceed}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-green-200 transition transform active:scale-95 flex items-center gap-2"
          >
            {loading ? (
              <span>Opening...</span>
            ) : (
              <>
                <span>Open File & Print</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrintJobTicketModal;