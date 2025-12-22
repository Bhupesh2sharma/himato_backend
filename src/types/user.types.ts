export type UserRole = 'traveler' | 'travel_agent';

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string | null;
  email: string;
  phone: string | null;
  business_name: string | null;
  business_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserProfileDto {
  role: UserRole;
  full_name?: string;
  email: string;
  phone?: string;
  business_name?: string;
  business_description?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

