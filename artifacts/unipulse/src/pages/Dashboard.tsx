import { useGetMyProfile } from "@workspace/api-client-react";
import StudentDashboard from "./dashboards/StudentDashboard";
import PsychologistDashboard from "./dashboards/PsychologistDashboard";
import AdminDashboard from "./dashboards/AdminDashboard";
import FacultyDashboard from "./dashboards/FacultyDashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: profile, isLoading } = useGetMyProfile();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) return null;

  switch (profile.role) {
    case "student":
      return <StudentDashboard />;
    case "psychologist":
      return <PsychologistDashboard />;
    case "admin":
      return <AdminDashboard />;
    case "faculty":
      return <FacultyDashboard />;
    default:
      return <div>Unknown role</div>;
  }
}
