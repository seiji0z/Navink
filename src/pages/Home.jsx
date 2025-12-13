import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Tokens from "../components/dashboard/TokensCard";
import CurrentQueues from "../components/dashboard/CurrentQueuesCard";
import Notifications from "../components/dashboard/NotificationsCard";
import PrintHistory from "../components/dashboard/PrintHistoryCard";
import PoliciesCard from "../components/dashboard/PoliciesCard";
import PrintButton from "../components/dashboard/PrintButton";

function Home() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-sky-100 overflow-hidden relative">
      
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className={`
        fixed md:static inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
        ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <Sidebar 
          isOpen={isOpen} 
          setIsOpen={setIsOpen}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />
      </div>

      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-40 bg-white p-2 rounded-lg shadow-lg text-navi hover:bg-gray-50"
        aria-label="Toggle sidebar"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <main className="flex-1 h-screen overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col w-full">
        <div className="flex justify-end sm:justify-between items-center mb-6 pl-12 sm:pl-0">
            <h2 className="hidden sm:block text-2xl sm:text-3xl font-semibold text-navi mb-6">Dashboard</h2>
            <PrintButton /> 
        </div>

        <div className="md:overflow-hidden grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 pb-20 sm:pb-6">
          <Tokens />
          <CurrentQueues />
          <Notifications />
          <PoliciesCard />
          <PrintHistory />
        </div>
      </main>
    </div>
  );
}

export default Home;