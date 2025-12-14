// src/components/systemConfiguration/PrinterManagement.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../../supabaseClient";
import logo from "../../../assets/icons/toggle-icon.svg";

function PrinterManagement({ staffId}) {
  const [isOpen, setIsOpen] = useState(true);
  const [printers, setPrinters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    printer_name: "",
    location: "",
    status: "Online",
    ink_level: 100,
  });

  useEffect(() => {
    fetchPrinters();
  }, []);

  const fetchPrinters = async () => {
    const { data, error } = await supabase
      .from("printer")
      .select("*")
      .order("printer_id");
    if (error) console.error(error);
    else setPrinters(data || []);
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!staffId) return alert("Staff ID required");

    if (editingId) {
      // UPDATE
      const { error } = await supabase
        .from("printer")
        .update({
          printer_name: form.printer_name,
          location: form.location,
          status: form.status,
          last_updated: new Date().toISOString(),
        })
        .eq("printer_id", editingId);

      if (!error) {
        await logAudit("Update Printer", { printer_id: editingId, ...form });
        setEditingId(null);
      }
    } else {
      // INSERT
      const { data, error } = await supabase
        .from("printer")
        .insert({
          printer_name: form.printer_name,
          location: form.location,
          status: form.status,
          ink_level: form.ink_level,
        })
        .select()
        .single();

      if (!error) {
        await logAudit("Add Printer", { printer_id: data.printer_id, ...form });
      }
    }

    resetForm();
    fetchPrinters();
  };

  const handleEdit = (printer) => {
    setForm({
      printer_name: printer.printer_name,
      location: printer.location,
      status: printer.status,
      ink_level: printer.ink_level,
    });
    setEditingId(printer.printer_id);
    setShowAddForm(true);
  };

  const handleDelete = async (printer) => {
    if (!confirm(`Delete printer "${printer.printer_name}" permanently?`)) return;

    const { error } = await supabase
      .from("printer")
      .delete()
      .eq("printer_id", printer.printer_id);

    if (!error) {
      await logAudit("Delete Printer", {
        printer_name: printer.printer_name,
        location: printer.location,
      });
      fetchPrinters();
    }
  };

  const toggleStatus = async (printer) => {
    const newStatus = printer.status === "Online" ? "Offline" : "Online";
    const { error } = await supabase
      .from("printer")
      .update({ 
        status: newStatus,
        last_updated: new Date().toISOString()
      })
      .eq("printer_id", printer.printer_id);

    if (!error) {
      await logAudit("Update Printer Status", {
        printer_name: printer.printer_name,
        old_value: printer.status,
        new_value: newStatus,
      });
      fetchPrinters();
    }
  };

  const logAudit = async (action, details) => {
    await supabase.from("audit_log").insert({
      staff_id: staffId,
      action,
      entity: "printer",
      details,
    });
  };

  const resetForm = () => {
    setForm({ printer_name: "", location: "", status: "Online", ink_level: 100 });
    setEditingId(null);
    setShowAddForm(false);
  };

  return (
    <div className="bg-white rounded-3xl shadow-md border border-gray-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 bg-white hover:bg-gray-50 flex items-center justify-between text-left transition"
      >
        <h2 className="text-lg font-semibold text-gray-700">Printer Management</h2>
        <img
          src={logo}
          alt="Toggle"
          className={`w-5 h-5 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="p-6 bg-gray-50">
          <button
            onClick={() => setShowAddForm(true)}
            className="mb-4 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition"
          >
            + Add New Printer
          </button>

          {showAddForm && (
            <form onSubmit={handleSubmit} className="mb-6 p-4 bg-white rounded-lg border">
              <h3 className="font-semibold mb-3">
                {editingId ? "Edit Printer" : "Add New Printer"}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Printer Name (e.g. HP LaserJet 400)"
                  value={form.printer_name}
                  onChange={(e) => setForm({ ...form, printer_name: e.target.value })}
                  className="px-3 py-2 border rounded-lg"
                />
                <input
                  required
                  placeholder="Location (e.g. Library 2nd Floor)"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="px-3 py-2 border rounded-lg"
                />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="px-3 py-2 border rounded-lg"
                >
                  <option>Online</option>
                  <option>Offline</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.ink_level}
                  onChange={(e) => setForm({ ...form, ink_level: e.target.value })}
                  className="px-3 py-2 border rounded-lg"
                  placeholder="Ink Level %"
                />
              </div>
              <div className="mt-4 flex gap-2">
                <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-lg">
                  {editingId ? "Update" : "Add"} Printer
                </button>
                <button type="button" onClick={resetForm} className="px-4 py-2 border rounded-lg">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <p>Loading printers...</p>
          ) : printers.length === 0 ? (
            <p className="text-gray-500 italic">No printers configured yet.</p>
          ) : (
            <div className="grid gap-4">
              {printers.map((p) => (
                <div
                  key={p.printer_id}
                  className="p-4 bg-white rounded-lg border flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{p.printer_name}</h3>
                    <p className="text-sm text-gray-600">{p.location}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span>Ink: <strong className={p.ink_level < 20 ? "text-red-600" : ""}>
                        {p.ink_level}%
                      </strong></span>
                      <span>• Updated: {new Date(p.last_updated).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleStatus(p)}
                      className={`px-3 py-1 rounded-lg text-sm font-medium ${
                        p.status === "Online"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {p.status}
                    </button>
                    <button
                      onClick={() => handleEdit(p)}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PrinterManagement;