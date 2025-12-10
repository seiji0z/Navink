import React, { useState, useEffect } from "react"; 
import Sidebar from "../components/Sidebar";
import ProfileCard from "../components/ProfileCard";
import FeedbackCard from "../components/FeedbackCard";
import { supabase } from "../supabaseClient"; 

export default function Profile() {
  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false); 
  
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState("");
  const [user, setUser] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch all profile data
  useEffect(() => {
    async function fetchProfile() {
      try {
        setLoading(true);
        // Get user
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError || !user) throw userError || new Error("No user found");
        setUser(user);

        // Get student data
        const { data: student, error: studentError } = await supabase
          .from("student")
          .select("full_name, course, year_level, profile_photo")
          .eq("user_id", user.id)
          .single();
        if (studentError) throw studentError;
        setStudentData(student);

      } catch (err) {
        console.error("Error loading profile:", err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  // Helper to get just the first name
  const getFirstName = (fullName) => {
    if (!fullName) return "there"; 
    return fullName.split(" ")[0]; 
  };

  return (
    <div className="flex h-screen bg-sky-50 overflow-hidden relative">
      
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar with Slide-in Logic */}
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

      {/* Mobile Hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className={`
          md:hidden fixed top-4 left-4 z-40 bg-white p-2 rounded-lg shadow-lg text-navi
          ${mobileOpen ? "hidden" : ""} 
        `}
        aria-label="Open sidebar"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto p-4 sm:p-6 lg:p-8 w-full">
        <div className="max-w-7xl mx-auto">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-6 sm:mb-8 pl-12 sm:pl-0">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-navi">Profile</h2>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800 leading-tight">
                {loading
                  ? "Loading..."
                  : `Looking good, ${getFirstName(studentData?.full_name)}!`}
              </h1>
            </div>
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 pb-20 sm:pb-0">
            
            <div className="lg:col-span-2">
                <ProfileCard
                  user={user}
                  initialStudentData={studentData}
                  setParentStudentData={setStudentData}
                  isParentLoading={loading}
                  password={password}
                  setPassword={setPassword}
                />
            </div>

            <div className="lg:col-span-1">
                <FeedbackCard feedback={feedback} setFeedback={setFeedback} />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}