export interface RoleRecord {
  id: string;
  name: string;
}

export interface BranchRecord {
  id: string;
  name: string;
}

export interface StaffUserRecord {
  id: string;
  name: string;
  email: string;
  role?: RoleRecord | null;
  branch?: BranchRecord | null;
  active?: boolean;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  clockIn: string;
  clockOut: string | null;
  date?: string;
}
