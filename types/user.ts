export type UserRole = "Super Admin" | "Store Owner";

export interface UserProfile {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export type StoreMemberRole = "Owner" | "Manager" | "Staff";

export interface StoreMember {
  id: string;
  store_id: string;
  user_id: string;
  role: StoreMemberRole;
  created_at: string;
}