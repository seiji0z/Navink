// components/systemConfiguration/AuditLog.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../../supabaseClient";

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      const { data, error } = await supabase
        .from("audit_log")
        .select(`
          datetime_created,
          staff_id,
          action,
          details,
          staff:staff_id (email, full_name)
        `)
        .order("datetime_created", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Error fetching audit logs:", error);
      } else {
        setLogs(data || []);
      }
      setLoading(false);
    };
    fetchLogs();
  }, []);

  const formatDetail = (log) => {
    const d = log.details;
    if (log.action === "Update Printer Status") {
      return `${d.printer_name} (${d.location}) → ${d.old_value} to ${d.new_value}`;
    }
    if (log.action === "Update Setting") {
      const names = {
        default_paper_size: "Default Paper Size",
        default_copies: "Default Copies",
        default_duplex: "Default Duplex",
        default_color_mode: "Default Color Mode",
      };
      const name = names[d.setting_key] || d.setting_key;
      return `${name}: ${d.old_value} → ${d.new_value}`;
    }
    return JSON.stringify(d);
  };

  if (loading) return <p>Loading audit log...</p>;

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md">
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Recent Audit Log</h2>
      {logs.length === 0 ? (
        <p className="text-sm text-gray-500 italic">No activity recorded yet.</p>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto text-sm">
          {logs.map((log, i) => (
            <div key={i} className="border-b border-gray-200 pb-3 last:border-0">
              <div className="flex justify-between text-xs text-gray-500">
                <span className="font-medium text-gray-700">
                  {log.staff?.email || log.staff_id}
                </span>
                <span>{new Date(log.datetime_created).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-gray-800">{formatDetail(log)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}