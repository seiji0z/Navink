import React, { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { supabase } from "../../supabaseClient"

const AdminRoute = () => {
  const [loading, setLoading] = useState(true);
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    const checkUserRole = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("staff")
          .select("user_id")
          .eq("user_id", user.id)
          .single();

        if (data && !error) {
          setIsStaff(true);
        }
      } catch (error) {
        console.error("Auth check failed", error);
      } finally {
        setLoading(false);
      }
    };

    checkUserRole();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-sky-100">
        <p className="text-xl text-sky-700 font-bold">Verifying Access...</p>
      </div>
    );
  }

  return isStaff ? <Outlet /> : <Navigate to="/" replace />;
};

export default AdminRoute;