
import { Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import SchedulePage from "./pages/Schedule";
import DeadlinesPage from "./pages/Deadlines";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import CalendarPage from "./pages/Calendar";
import Focus from "./pages/Focus";


const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/deadlines" element={<DeadlinesPage />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/focus" element={<Focus />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default App;
