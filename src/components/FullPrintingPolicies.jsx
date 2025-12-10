import React from "react";

function FullPrintingPolicies() {
  return (
    <div className="w-full max-w-10xl mx-auto bg-white p-6 sm:p-10 rounded-3xl mb-10">
      
      {/* Header */}
      <div className="mb-8 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-navi mb-2">Navink Guidelines</h1>
          <p className="text-gray-500 text-sm sm:text-base">Please review the following rules regarding the university printing services.</p>
      </div>

      <div className="space-y-8 text-sm sm:text-base text-gray-700 leading-relaxed">
        
        {/* Section 1 */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F6D8B] mb-3 flex items-center">
            <span className="bg-sky-100 text-[#1F6D8B] w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm shrink-0">1</span>
            General Guidelines
          </h2>
          <div className="pl-11 space-y-3">
            <p>
              Printing services are available in the <b>Knowledge Center (BYOD) Laboratory </b> 
              and the <b>Custodian’s Office (D521)</b> for <span className="text-red-500 font-medium">academic purposes only</span>.
            </p>
            <p>
              The printing process is managed through the <b>Online Print Management System</b>. 
              Students must provide their own paper upon pickup.
            </p>
          </div>
        </section>

        {/* Section 2 */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F6D8B] mb-3 flex items-center">
            <span className="bg-sky-100 text-[#1F6D8B] w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm shrink-0">2</span>
            Tokens & Quotas
          </h2>
          <div className="pl-11">
            <ul className="list-disc space-y-2 marker:text-gray-400">
              <li>Each student is allocated <b className="text-green-600">500 tokens per semester</b>.</li>
              <li>Tokens are <b>non-transferable</b> and <b>reset each semester</b>.</li>
              <li>Unused tokens do not carry over.</li>
            </ul>
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F6D8B] mb-3 flex items-center">
            <span className="bg-sky-100 text-[#1F6D8B] w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm shrink-0">3</span>
            Printing Costs
          </h2>
          <div className="pl-11">
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <ul className="space-y-2">
                  <li className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                      <span>Black & White (Text)</span>
                      <span className="font-bold text-navi">1 Token / page</span>
                  </li>
                  <li className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                      <span>Color (Text/Mixed)</span>
                      <span className="font-bold text-navi">10 Tokens / page</span>
                  </li>
                  <li className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                      <span>Black & White (Image*)</span>
                      <span className="font-bold text-navi">10 Tokens / page</span>
                  </li>
                  <li className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                      <span>Color (Image*)</span>
                      <span className="font-bold text-navi">15 Tokens / page</span>
                  </li>
                </ul>
            </div>
            <p className="text-xs text-gray-500 mt-2 italic">
              *Image prints are defined as pages where 60% or more of the layout is occupied by ink/images.
            </p>
          </div>
        </section>

        {/* Section 4 */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F6D8B] mb-3 flex items-center">
            <span className="bg-sky-100 text-[#1F6D8B] w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm shrink-0">4</span>
            Process
          </h2>
          <div className="pl-11">
             <ol className="relative border-l border-gray-200 ml-2">                  
                <li className="mb-6 ml-6">
                    <span className="absolute flex items-center justify-center w-6 h-6 bg-sky-100 rounded-full -left-3 ring-4 ring-white">
                        <div className="w-2 h-2 bg-[#1F6D8B] rounded-full"></div>
                    </span>
                    <h3 className="font-semibold text-gray-900 mb-1">Upload & Schedule</h3>
                    <p className="text-sm text-gray-500">Upload file, select options (size, color), and schedule pickup.</p>
                </li>
                <li className="mb-6 ml-6">
                    <span className="absolute flex items-center justify-center w-6 h-6 bg-sky-100 rounded-full -left-3 ring-4 ring-white">
                        <div className="w-2 h-2 bg-[#1F6D8B] rounded-full"></div>
                    </span>
                    <h3 className="font-semibold text-gray-900 mb-1">Approval</h3>
                    <p className="text-sm text-gray-500">Administrator reviews. Tokens are deducted upon approval.</p>
                </li>
                <li className="mb-6 ml-6">
                    <span className="absolute flex items-center justify-center w-6 h-6 bg-sky-100 rounded-full -left-3 ring-4 ring-white">
                         <div className="w-2 h-2 bg-[#1F6D8B] rounded-full"></div>
                    </span>
                    <h3 className="font-semibold text-gray-900 mb-1">Printing</h3>
                    <p className="text-sm text-gray-500">Custodians print the document.</p>
                </li>
                <li className="ml-6">
                    <span className="absolute flex items-center justify-center w-6 h-6 bg-green-100 rounded-full -left-3 ring-4 ring-white">
                         <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                    </span>
                    <h3 className="font-semibold text-gray-900 mb-1">Pickup</h3>
                    <p className="text-sm text-gray-500">Bring replacement paper to collect your document.</p>
                </li>
            </ol>
          </div>
        </section>

        {/* Section 5 */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F6D8B] mb-3 flex items-center">
            <span className="bg-sky-100 text-[#1F6D8B] w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm shrink-0">5</span>
            Honor Code
          </h2>
          <div className="pl-11">
            <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg">
                <p className="text-red-800 font-medium">Warning</p>
                <p className="text-red-700 mt-1">
                    <b>Dishonesty</b> (tampering with files, duplicate submissions) will result in 
                    revocation of tokens and disciplinary action.
                </p>
            </div>
          </div>
        </section>

      </div>

      <div className="mt-10 pt-6 border-t text-center">
        <p className="text-gray-400 text-xs italic">
          RA 10173 (Data Privacy Act) Compliant
        </p>
      </div>
    </div>
  );
}

export default FullPrintingPolicies;