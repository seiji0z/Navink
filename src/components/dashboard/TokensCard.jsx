import React, { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";

function Tokens() {
  const [tokens, setTokens] = useState(0); 
  const [maxTokens] = useState(500);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTokenBalance = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) throw userError || new Error("No user logged in");

        const { data, error } = await supabase
          .from("student")
          .select("token_balance")
          .eq("user_id", user.id)
          .single();

        if (error) throw error;

        setTokens(data?.token_balance ?? 0);
      } catch (err) {
        console.error("Error fetching tokens:", err.message);
        setTokens(0);
      } finally {
        setLoading(false);
      }
    };

    fetchTokenBalance();
  }, []);

  const getColorStatus = () => {
    const percentage = (tokens / maxTokens) * 100;

    if (percentage <= 20) {
      return {
        border: "border-red-500",
        text: "text-red-500",
      };
    } else if (percentage <= 50) {
      return {
        border: "border-yellow-400",
        text: "text-yellow-500",
      };
    } else {
      return {
        border: "border-[#61C580]",
        text: "text-green-600",
      };
    }
  };

  const colors = getColorStatus();

  if (loading) {
    return (
      <div className="col-span-1 flex justify-center items-center">
        <p className="text-gray-500">Loading token balance...</p>
      </div>
    );
  }

  return (
    <div className="col-span-1 md:col-span-2 xl:col-span-1 w-full flex justify-center items-center h-full min-h-[280px]">
      <div
        className={`relative w-full max-w-[300px] aspect-square rounded-full bg-white flex flex-col justify-center items-center shadow-lg border-[6px] sm:border-8 mx-auto p-4 transition-colors duration-300 ${colors.border}`}
      >
        <h3 className="text-lg sm:text-2xl font-medium text-gray-500">
          Available Tokens
        </h3>

        <div className="flex items-baseline gap-1 mt-2 pb-2 sm:pb-5">
          <span
            className={`text-4xl sm:text-6xl font-bold transition-colors duration-300 ${colors.text}`}
          >
            {tokens}
          </span>
          <span className="text-lg sm:text-2xl font-normal text-gray-400">
            / {maxTokens}
          </span>
        </div>

        <p className="text-center text-xs sm:text-sm text-gray-400 px-2 leading-tight">
          Tokens will reset at the start
          <br className="hidden sm:block" /> of the next semester
        </p>
      </div>
    </div>
  );
}

export default Tokens;