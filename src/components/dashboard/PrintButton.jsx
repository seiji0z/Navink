import React from "react";
import { useNavigate } from "react-router-dom";
import printIcon from "../../assets/icons/print-files-icon-rev.png"; 

function PrintButton() {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate("/print-files")}
      className="
        fixed bottom-6 right-6 z-40 p-4 shadow-xl
        sm:static sm:shadow-lg sm:p-3 sm:px-6
        bg-white hover:bg-sky-50 transition-all 
        rounded-full sm:rounded-xl border border-gray-200
        flex items-center gap-2 group
        transition-transform hover:scale-105 duration-300
      "
      title="Print Files"
    >
      <img
        src={printIcon}
        alt="Print"
        className="w-6 h-6"
      />
      <span className="hidden sm:inline font-medium text-navi">Print New File</span>
    </button>
  );
}

export default PrintButton;