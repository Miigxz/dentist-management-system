import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import Patients from "./pages/Patients";
import Appointments from "./pages/Appointments";
import PublicAppointment from "./pages/PublicAppointment";
import Services from "./pages/Services";
import { Navigate, Route, Routes } from "react-router";
import { useAuth } from "./context/AuthContext";

const App = () => {
  const { user, loading, signOut } = useAuth();
  const title = "Happy Doctor Dental Clinic";

  if (loading) {
    return <main className="grid min-h-screen place-items-center"><span className="loading loading-spinner loading-lg text-primary" aria-label="Checking your session" /></main>;
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/create-appointment" element={<PublicAppointment />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen md:flex">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <Header title={title} name={user.email ?? "Clinic team"} onSignOut={signOut} />
        <div className="p-6">
          <Routes>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/" element={<Home />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/services" element={<Services />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/create-appointment" element={<PublicAppointment />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default App;
