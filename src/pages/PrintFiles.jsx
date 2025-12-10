import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Stepper from "../components/Stepper";
import StepUploadPreview from "../components/steps/StepUploadPreview";
import StepConfigurePrint from "../components/steps/StepConfigurePrint";
import StepChoosePrinter from "../components/steps/StepChoosePrinter";  
import StepReviewConfirm from "../components/steps/StepReviewConfirm";
import StepAgreementConfirm from "../components/steps/StepAgreementConfirm";
import { supabase } from "../supabaseClient";

export default function PrintFiles() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [printData, setPrintData] = useState({});
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);

  const steps = [
    "Upload & Preview",
    "Configure Request",
    "Choose Printer",
    "Review & Confirm",
    "Agreement & Finish",
  ];

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: { user: supaUser } } = await supabase.auth.getUser();
        if (!supaUser) return;

        if (mounted) setUser(supaUser);

        const { data: studentRow } = await supabase
          .from("student")
          .select("*")
          .eq("user_id", supaUser.id)
          .maybeSingle();

        if (mounted) setStudent(studentRow);
      } catch (err) {
        console.warn("Error fetching user/student:", err);
      }
    })();

    return () => (mounted = false);
  }, []);

  const nextStep = (data) => {
    if (data) setPrintData((prev) => ({ ...prev, ...data }));
    setCurrentStep((s) => Math.min(s + 1, steps.length));
  };

  const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const handleFinish = async () => {
    setPrintData({});
    setCurrentStep(1);

    try {
      const { data: { user: supaUser } } = await supabase.auth.getUser();
      const { data: studentRow } = await supabase
        .from("student")
        .select("*")
        .eq("user_id", supaUser.id)
        .maybeSingle();
      setStudent(studentRow);
    } catch (e) {
      console.warn(e);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <StepUploadPreview onNext={nextStep} />;
      case 2:
        return <StepConfigurePrint onNext={nextStep} onBack={prevStep} data={printData} />;
      case 3:
        return <StepChoosePrinter onNext={nextStep} onBack={prevStep} data={printData} />;
      case 4:
        return (
          <StepReviewConfirm
            onBack={prevStep}
            onNext={nextStep}
            data={printData}
            user={user}
            student={student}
          />
        );
      case 5:
        return (
          <StepAgreementConfirm
            onBack={prevStep}
            onFinish={handleFinish}
            data={printData}
            user={user}
            student={student}
            setStudent={setStudent}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="fade-in flex h-screen bg-sky-100 overflow-hidden">
      <Sidebar 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className={`
          md:hidden fixed top-4 left-4 z-40 bg-white p-2 rounded-lg shadow-lg
          ${mobileOpen ? "hidden" : ""} 
        `}      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <main className="flex-1 h-screen overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col">
        <h2 className="hidden sm:block text-2xl sm:text-3xl font-semibold text-navi mb-6">Print Files</h2>
        <div className="flex flex-col gap-6">
          <div className="my-2 sm:my-6">
            <Stepper steps={steps} currentStep={currentStep} />
          </div>
          <div className="mt-4">{renderStep()}</div>
        </div>
      </main>
    </div>
  );
}