import { Placeholder } from "@/components/placeholder";

// RoleGate blocks the page for the wrong role, and Next dev reports an instant navigation check error (L1).
// When building the real screen, revisit the blocking approach so this line can go.
export const instant = false;

export default function AdminCourseRequestsPage() {
  return (
    <Placeholder page="admin.courseRequests" />
  );
}
