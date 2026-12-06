import {
  AlertTriangle,
  Copy,
  File,
  FileBarChart2,
  FileText,
  History,
  LayoutGrid,
  Link2,
  Monitor,
  Send,
  TrendingUp,
  UserPen,
  Users,
} from "lucide-react";

export const trackerNavigation = [
  {
    key: "overview",
    label: "Overview",
    to: "/tracker/overview",
    icon: LayoutGrid,
    group: "Core",
  },
  {
    key: "beneficiaries",
    label: "Beneficiaries",
    to: "/tracker/beneficiaries",
    icon: Users,
    group: "Core",
  },
  {
    key: "progress",
    label: "Progress",
    to: "/tracker/progress",
    icon: TrendingUp,
    group: "Core",
  },
  {
    key: "recommendations",
    label: "Recommendations",
    to: "/tracker/recommendations",
    icon: Send,
    group: "Intelligence",
  },
  {
    key: "duplicates",
    label: "Duplicates",
    to: "/tracker/duplicates",
    icon: Copy,
    group: "Intelligence",
  },
  {
    key: "attention",
    label: "Attention",
    to: "/tracker/attention",
    icon: AlertTriangle,
    group: "Intelligence",
  },
  {
    key: "integrations",
    label: "Integrations",
    to: "/tracker/integrations",
    icon: Link2,
    group: "Operations",
  },
  {
    key: "reports",
    label: "Reports",
    to: "/tracker/reports",
    icon: FileBarChart2,
    group: "Operations",
  },
  {
    key: "admin-systems",
    label: "Systems",
    to: "/admin/systems",
    icon: Monitor,
    group: "Admin",
    roles: ["ADMIN"],
  },
  {
    key: "admin-users",
    label: "Users",
    to: "/admin/users",
    icon: Users,
    group: "Admin",
    roles: ["ADMIN"],
  },
  {
    key: "admin-audit",
    label: "Audit Log",
    to: "/admin/audit",
    icon: FileText,
    group: "Admin",
    roles: ["ADMIN"],
  },
];

export const portalNavigation = [
  {
    key: "dashboard",
    label: "Dashboard",
    to: "/portal/dashboard",
    icon: LayoutGrid,
  },
  {
    key: "register-student",
    label: "Register Student",
    to: "/portal/beneficiaries/register",
    icon: UserPen,
  },
  {
    key: "beneficiaries",
    label: "Beneficiaries",
    to: "/portal/beneficiaries",
    icon: Users,
  },
  {
    key: "enrollments",
    label: "Enrollments",
    to: "/portal/enrollments",
    icon: FileText,
  },
  {
    key: "programmes",
    label: "Programmes",
    to: "/portal/programmes",
    icon: File,
  },
  {
    key: "updates",
    label: "Updates History",
    to: "/portal/updates",
    icon: History,
  },
  {
    key: "reports",
    label: "Reports",
    to: "/portal/reports",
    icon: FileBarChart2,
  },
];

export const appLabels = {
  tracker: "Unified Beneficiary Tracker",
  portal: "Programme Management Portal",
};
