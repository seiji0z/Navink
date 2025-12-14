import React, { useEffect, useState } from "react";
import { supabase } from "../../../supabaseClient";

function QueueFilter({ onSearchChange, onFilterChange, onClear }) {
  // State for dynamic options
  const [printerOptions, setPrinterOptions] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);

  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        // Fetch all printers
        const { data, error } = await supabase
          .from("printer")
          .select("printer_name, location")
          .order("printer_name");

        if (error) throw error;

        if (data) {
          // 1. Get Printer Names
          setPrinterOptions(data.map((p) => p.printer_name));

          // 2. Get Unique Locations
          const uniqueLocations = [...new Set(data.map((p) => p.location))];
          setLocationOptions(uniqueLocations);
        }
      } catch (err) {
        console.error("Error fetching filter options:", err);
      }
    };

    fetchFilterOptions();
  }, []);

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md mb-6">
      <h2 className="text-lg font-semibold text-gray-700 mb-4">
        Filter & Search
      </h2>
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
        {/* Search Input */}
        <input
          type="text"
          placeholder="Search Job ID or Student Name"
          onChange={(e) => onSearchChange?.(e.target.value)}
          className="w-full sm:flex-1 px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 min-w-[200px]"
        />

        {/* Status Filter (Static is fine here) */}
        <select
          onChange={(e) => onFilterChange?.("status", e.target.value)}
          className="w-full sm:w-auto min-w-[160px] px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
        >
          <option value="">All Status</option>
          <option value="Printing">Printing</option>
          <option value="Waiting">Waiting</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        {/* Dynamic Printer Filter */}
        <select
          onChange={(e) => onFilterChange?.("printer", e.target.value)}
          className="w-full sm:w-auto min-w-[160px] px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
        >
          <option value="">All Printers</option>
          {printerOptions.map((name, index) => (
            <option key={index} value={name}>
              {name}
            </option>
          ))}
        </select>

        {/* Dynamic Location Filter (Replaced Department) */}
        <select
          onChange={(e) => onFilterChange?.("location", e.target.value)}
          className="w-full sm:w-auto min-w-[160px] px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
        >
          <option value="">All Locations</option>
          {locationOptions.map((loc, index) => (
            <option key={index} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        {/* Clear Button */}
        <button
          onClick={onClear}
          className="text-sky-600 hover:text-sky-700 text-sm font-medium whitespace-nowrap"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
}

export default QueueFilter;