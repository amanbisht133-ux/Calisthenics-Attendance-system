import { Navigate, Route, Routes } from "react-router-dom";
import { OnlineLeads } from "@/components/OnlineLeads";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { TrainerLayout } from "@/components/layout/TrainerLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Login } from "@/pages/Login";

import { Attendance } from "@/pages/trainer/Attendance";
import { PTSessions } from "@/pages/trainer/PTSessions";
import { Fees } from "@/pages/trainer/Fees";

import { AdminOverview } from "@/pages/admin/AdminOverview";
import { Members } from "@/pages/admin/Members";
import { MemberProfile } from "@/pages/admin/MemberProfile";
import { Branches } from "@/pages/admin/Branches";
import { Batches } from "@/pages/admin/Batches";
import { Trainers } from "@/pages/admin/Trainers";
import { AttendanceLog } from "@/pages/admin/AttendanceLog";
import { DemoVisitors } from "@/pages/admin/DemoVisitors";
import { PTSessionsLog } from "@/pages/admin/PTSessionsLog";
import { ExpiredMemberships } from "@/pages/admin/ExpiredMemberships";
import { ExceptionReport } from "@/pages/admin/ExceptionReport";
import { Reports } from "@/pages/admin/Reports";
import { Reminders } from "@/pages/admin/Reminders";
import { AdminLeaderboard } from "@/pages/admin/Leaderboard";
import { Renewals } from "@/pages/admin/Renewals";
import { PaymentsToConfirm } from "@/pages/admin/PaymentsToConfirm";

function RoleRedirect() {
  const { session, profile, loading } = useAuth();
  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={profile?.role === "admin" ? "/admin" : "/trainer"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RoleRedirect />} />

      <Route element={<ProtectedRoute allowRole="trainer" />}>
        <Route element={<TrainerLayout />}>
          <Route path="/trainer" element={<Attendance />} />
          <Route path="/trainer/batch/:batchId" element={<Attendance />} />
          <Route path="/trainer/pt" element={<PTSessions />} />
          <Route path="/trainer/fees" element={<Fees />} />
          <Route path="/trainer/leads" element={<OnlineLeads />} />
          <Route path="/trainer/*" element={<Navigate to="/trainer" replace />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowRole="admin" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/members" element={<Members />} />
          <Route path="/admin/members/:memberId" element={<MemberProfile />} />
          <Route path="/admin/branches" element={<Branches />} />
          <Route path="/admin/batches" element={<Batches />} />
          <Route path="/admin/trainers" element={<Trainers />} />
          <Route path="/admin/attendance" element={<AttendanceLog />} />
          <Route path="/admin/online-leads" element={<OnlineLeads canExport />} />
          <Route path="/admin/demo-visitors" element={<DemoVisitors />} />
          <Route path="/admin/pt-sessions" element={<PTSessionsLog />} />
          <Route path="/admin/expired" element={<ExpiredMemberships />} />
          <Route path="/admin/reminders" element={<Reminders />} />
          <Route path="/admin/renewals" element={<Renewals />} />
          <Route path="/admin/payments-to-confirm" element={<PaymentsToConfirm />} />
          <Route path="/admin/leaderboard" element={<AdminLeaderboard />} />
          <Route path="/admin/exceptions" element={<ExceptionReport />} />
          <Route path="/admin/reports" element={<Reports />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
