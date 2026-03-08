import React, { useState } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import MobileBottomNav from './MobileBottomNav';
import MobileTopBar from './MobileTopBar';
import MobileDrawer from './MobileDrawer';

const MobileLayout: React.FC = () => {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    return (
        <div className="mobile-container bg-[#050505] min-h-screen relative overflow-x-hidden">
            {/* Background Glows for visionOS feel */}
            <div className="fixed top-[-200px] left-[-200px] w-[600px] h-[600px] bg-[#8A3FFC]/10 blur-[120px] pointer-events-none z-0" />
            <div className="fixed bottom-[-200px] right-[-200px] w-[600px] h-[600px] bg-[#8A3FFC]/5 blur-[120px] pointer-events-none z-0" />

            <MobileTopBar onMenuClick={() => setIsDrawerOpen(true)} />

            <MobileDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
            />

            {/* Dynamic Content Outlet */}
            <main className="flex-1 relative z-10 pt-24">
                <Outlet />
            </main>

            {/* Floating Bottom Nav */}
            <MobileBottomNav />
        </div>
    );
};

export default MobileLayout;
