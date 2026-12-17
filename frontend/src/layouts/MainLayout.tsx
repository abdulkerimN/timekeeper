
import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-background text-foreground transition-colors duration-200">
      <Sidebar
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
      />

      <div className="min-h-screen bg-background transition-colors duration-200 lg:pl-[260px]">
        <Topbar onMenuClick={() => setMobileOpen(true)} />

        <main className="mx-auto min-h-[calc(100vh-64px)] max-w-[1600px] bg-background p-5 text-foreground transition-colors duration-200 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
