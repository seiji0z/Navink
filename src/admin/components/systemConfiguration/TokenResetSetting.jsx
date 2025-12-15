import React, { useState } from "react";
import { supabase } from "../../../supabaseClient";
import { AlertTriangle, Lock, Trash2, X } from "lucide-react"; 

const TokenResetSettings = () => {
  const [resetAmount, setResetAmount] = useState(500);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState("");
  const [hasBackedUp, setHasBackedUp] = useState(false);

  const handleInputChange = (e) => {
    let value = parseInt(e.target.value);
    if (isNaN(value)) value = 0;
    if (value < 0) value = 0;
    if (value > 500) value = 500;
    setResetAmount(value);
  };

  const initiateReset = () => {
    if (resetAmount < 0 || resetAmount > 500) {
      alert("Please enter a value between 0 and 500.");
      return;
    }
    setMessage({ type: "", text: "" });
    setShowModal(true);
  };

  const handleConfirmCleanup = async () => {
    if (!password) {
      alert("Password is required.");
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const { error } = await supabase.rpc("semester_cleanup_and_reset", {
        new_balance: resetAmount,
        password_input: password,
      });

      if (error) throw error;

      setMessage({
        type: "success",
        text: `Success: System cleaned and balances reset to ${resetAmount}.`,
      });
      setShowModal(false);
      setPassword("");
      setHasBackedUp(false);
    } catch (error) {
      console.error("Cleanup Error:", error);
      if (error.message.includes("Access Denied")) {
        alert("Incorrect Password.");
      } else {
        setShowModal(false);
        setMessage({
          type: "error",
          text: error.message || "Error: Failed to perform cleanup.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-700">
            End of Semester Maintenance
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Wipe transaction history, clean files, and reset tokens.
          </p>
        </div>
      </div>

      {/* Warning Box */}
      <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md">
        <div className="flex items-start">
          <AlertTriangle className="h-5 w-5 text-red-500 mr-2 mt-0.5" />
          <div>
            <p className="text-sm text-red-700 font-bold">
              Critical Zone
            </p>
            <p className="text-sm text-red-600">
              This action is irreversible. It deletes all print queues,
              transactions, uploaded files, and feedback.
            </p>
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div className="w-full sm:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            New Semester Balance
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
          onClick={initiateReset}
          className="px-4 py-2 rounded-md text-white font-medium shadow-sm bg-red-600 hover:bg-red-700 focus:ring-2 focus:ring-offset-2 focus:ring-red-500 flex items-center gap-2"
        >
          <Trash2 size={18} />
          Cleanup & Reset
        </button>
      </div>

      {/* Status Message */}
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

      {/* --- SECURITY MODAL --- */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Lock className="text-red-600" size={24} />
                Security Check
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-gray-600 text-sm">
                You are about to <strong>delete all semester data</strong> and
                reset student tokens to <strong>{resetAmount}</strong>.
              </p>

              <div className="bg-gray-100 p-3 rounded-md">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasBackedUp}
                    onChange={(e) => setHasBackedUp(e.target.checked)}
                    className="mt-1 h-4 w-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                  />
                  <span className="text-sm text-gray-700">
                    I verify that I have <strong>exported/backed up</strong> all
                    necessary data (Reports, Logs) for auditing purposes.
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Head Custodian Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secure password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmCleanup}
                  disabled={loading || !hasBackedUp || !password}
                  className={`px-4 py-2 text-sm font-medium text-white rounded-md shadow-sm ${
                    loading || !hasBackedUp || !password
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {loading ? "Processing..." : "Confirm Deletion"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TokenResetSettings;