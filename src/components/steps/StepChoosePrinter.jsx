// src/components/steps/StepChoosePrinter.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";

const StepChoosePrinter = ({ onNext, onBack, data }) => {
  const [printers, setPrinters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPrinter, setSelectedPrinter] = useState(null);

  useEffect(() => {
    const fetchPrinters = async () => {
      const { data, error } = await supabase
        .from("printer")
        .select("printer_id, printer_name, location, status")
        .eq("status", "Online")
        .order("location");

      if (error) {
        console.error("Failed to load printers:", error);
      } else {
        setPrinters(data || []);
        // Auto-select first one if only one available
        if (data?.length === 1) {
          setSelectedPrinter(data[0]);
        }
      }
      setLoading(false);
    };
    fetchPrinters();
  }, []);

  const handleNext = () => {
    // 1. Check if user actually picked one
    if (!selectedPrinter) {
      alert("Please select a printer from the list.");
      return;
    }

    // 2. Pass the ID from the 'printer' table to the next step
    onNext({
      ...data,
      // This ID comes from the object you fetched from the 'printer' table
      selectedPrinterId: selectedPrinter.printer_id, 
      selectedPrinterName: selectedPrinter.printer_name
    });
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-sky-700 mb-6">Choose Printer</h2>

      {loading ? (
        <p className="text-center py-8">Loading available printers...</p>
      ) : printers.length === 0 ? (
        <div className="text-center py-8 text-red-600">
          <p>No printers are currently online.</p>
          <p className="text-sm mt-2">Please contact the lab assistant.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {printers.map((p) => (
            <label
              key={p.printer_id}
              className={`block p-5 border-2 rounded-xl cursor-pointer transition-all
                ${selectedPrinter?.printer_id === p.printer_id
                  ? "border-sky-600 bg-sky-50 shadow-lg"
                  : "border-gray-300 hover:border-sky-400 hover:bg-gray-50"
                }`}
            >
              <input
                type="radio"
                name="printer"
                className="sr-only"
                checked={selectedPrinter?.printer_id === p.printer_id}
                onChange={() => setSelectedPrinter(p)}
              />
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg text-gray-800">
                    {p.printer_name}
                  </h3>
                  <p className="text-sm text-gray-600">{p.location}</p>
                </div>
                <div className="w-4 h-4 rounded-full border-4 border-sky-600"></div>
              </div>
            </label>
          ))}
        </div>
      )}

      <div className="flex justify-between mt-10">
        <button
          onClick={onBack}
          className="px-8 py-3 rounded-lg bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium"
        >
          ← Back
        </button>
        <button
          onClick={handleNext}
          disabled={!selectedPrinter}
          className={`px-8 py-3 rounded-lg font-medium transition
            ${selectedPrinter
              ? "bg-sky-600 hover:bg-sky-700 text-white"
              : "bg-gray-400 text-gray-600 cursor-not-allowed"
            }`}
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

export default StepChoosePrinter;