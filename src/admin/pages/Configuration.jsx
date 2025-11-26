import React, { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import AdminSidebar from "../components/AdminSidebar";
import PrintDetailsSettings from "../components/systemConfiguration/PrintDetailsSettings";
import PrinterManagement from "../components/systemConfiguration/PrinterManagement";
import AuditLog from "../components/systemConfiguration/AuditLog";

function Configuration() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentStaffId, setCurrentStaffId] = useState(null);
  const [staffEmail, setStaffEmail] = useState("");

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentStaffId(user.id);
        setStaffEmail(user.email || "staff@system");

        // Verify user is staff
        const { data } = await supabase
          .from("staff")
          .select("user_id")
          .eq("user_id", user.id)
          .single();

        if (!data) {
          alert("Access denied. Staff only.");
          window.location.href = "/";
        }
      } else {
        window.location.href = "/login";
      }
    };
    fetchUser();
  }, []);

  if (!currentStaffId) {
    return (
      <div className="flex items-center justify-center h-screen bg-sky-100">
        <p className="text-xl">Loading configuration...</p>
      </div>
    );
  }

  return (
    <div className="fade-in flex h-screen bg-sky-100 overflow-hidden">
      {/* Hamburger for mobile */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-white rounded-full shadow-lg px-4 py-2 flex items-center text-xl font-bold"
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
      >
        Menu
      </button>

      <AdminSidebar
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content */}
      <main className="flex-1 p-8 flex flex-col overflow-y-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          System Configuration
        </h1>

        {/* Print Details Settings */}
        <div className="mb-6">
          <PrintDetailsSettings staffId={currentStaffId} />
        </div>

        {/* Printer Management */}
        <div className="mb-6">
          <PrinterManagement staffId={currentStaffId} staffEmail={staffEmail} />
        </div>

        {/* Real Audit Log */}
        <div className="mt-6">
          <AuditLog />
        </div>
      </main>
    </div>
  );
}

export default Configuration;