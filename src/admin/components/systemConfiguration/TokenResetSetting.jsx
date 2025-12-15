import React, { useState } from "react";
import { supabase } from "../../../supabaseClient";

const TokenResetSettings = () => {
  const [resetAmount, setResetAmount] = useState(500);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleInputChange = (e) => {
    let value = parseInt(e.target.value);

    if (isNaN(value)) value = 0;

    if (value < 0) value = 0;
    if (value > 500) value = 500;

    setResetAmount(value);
  };

  const handleReset = async () => {
    if (resetAmount < 0 || resetAmount > 500) {
      alert("Please enter a value between 0 and 500.");
      return;
    }

    if (
      !window.confirm(
        `WARNING: SEMESTER RESET\n\nThis will reset the token balance of EVERY student to ${resetAmount}.\n\nAre you sure you want to proceed?`
      )
    ) {
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Call the RPC function we created in Step 1
      const { error } = await supabase.rpc("reset_semester_tokens", {
        new_balance: resetAmount,
      });

      if (error) throw error;

      setMessage({
        type: "success",
        text: `Success: All student balances reset to ${resetAmount}.`,
      });
    } catch (error) {
      console.error("Reset Error:", error);
      setMessage({
        type: "error",
        text: error.message || "Error: Failed to reset tokens.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-700">
            Semester Token Reset
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Reset all student token balances for the new semester.
          </p>
        </div>
      </div>

      <div className="bg-orange-50 border-l-4 border-orange-500 p-4 mb-6 rounded-r-md">
        <p className="text-sm text-orange-700">
          <strong>Warning:</strong> This overrides the standard token protection.
          Ensure the new semester has officially started.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div className="w-full sm:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            New Balance Amount (Max 500)
          </label>
          <input
            type="number"
            min="0"
            max="500"
            value={resetAmount}
            onChange={handleInputChange}
            className="w-full sm:w-48 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <button
          onClick={handleReset}
          disabled={loading}
          className={`px-4 py-2 rounded-md text-white font-medium shadow-sm transition-colors ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-red-600 hover:bg-red-700 focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          }`}
        >
          {loading ? "Processing..." : "Reset All Balances"}
        </button>
      </div>

      {message.text && (
        <div
          className={`mt-4 p-3 rounded-md text-sm ${
            message.type === "success"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
};

export default TokenResetSettings;