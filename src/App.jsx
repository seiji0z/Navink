import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "./supabaseClient";

import Splash from "./components/Splash";
import Landing from "./pages/Landing";
import Login from "./pages/Login";

import StudentRoute from "./components/StudentRoute";
import Home from "./pages/Home";
import HistoryPage from "./pages/History";
import SmoothFollower from "./components/SmoothFollower";
import PrintFiles from "./pages/PrintFiles";
import Policies from "./pages/Policies";
import Profile from "./pages/Profile";

import AdminRoute from "./admin/components/AdminRoute";
import AdminHome from "./admin/pages/AdminHome";
import PrintRequest from "./admin/pages/PrintRequest";
import ReviewPrint from "./admin/pages/ReviewPrint";
import Queue from "./admin/pages/Queue";
import Usage from "./admin/pages/Usage";
import Config from "./admin/pages/Configuration";

function App() {
    const [showSplash, setShowSplash] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [initialRoute, setInitialRoute] = useState(null);

    useEffect(() => {
        const checkAuthAndRoute = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            
            const isRedirect = window.location.hash.includes('access_token') || 
                               window.location.hash.includes('type=recovery');

            if (session || isRedirect) {
                setShowSplash(false);
                setInitialRoute('/login'); 
            } else {
                setInitialRoute('/');
            }
            
            setIsLoading(false);
        };

        checkAuthAndRoute();
    }, []);

    if (isLoading) {
        return null;
    }
    
    if (showSplash && initialRoute === '/') {
        return <Splash onFinish={() => setShowSplash(false)} />;
    }

    return (
        <BrowserRouter>
            <SmoothFollower />
            <Routes>
                <Route path="/" element={initialRoute === '/' ? <Landing /> : <Navigate to={initialRoute} replace />} />

                <Route path="/login" element={<Login />} />

                <Route element={<StudentRoute />}>
                    <Route path="/home" element={<Home />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/print-files" element={<PrintFiles />} />
                    <Route path="/policies" element={<Policies />} />
                    <Route path="/profile" element={<Profile />} />
                </Route>

                <Route element={<AdminRoute />}>
                    <Route path="/admin/home" element={<AdminHome />} />
                    <Route path="/admin/requests" element={<PrintRequest />} />
                    <Route path="/print-request/:id" element={<ReviewPrint />} />
                    <Route path="/admin/queue" element={<Queue />} />
                    <Route path="/admin/usage" element={<Usage />} />
                    <Route path="/admin/config" element={<Config />} />
                </Route>

            </Routes>
        </BrowserRouter>
    );
}

export default App;