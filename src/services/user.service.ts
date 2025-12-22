import { supabase } from '../config/database';
import { UserProfile, CreateUserProfileDto } from '../types/user.types';

export const createUserProfile = async (
  userId: string,
  data: CreateUserProfileDto
): Promise<UserProfile> => {
  const { data: profile, error } = await supabase
    .from('user_profiles')
    .insert({
      id: userId,
      role: data.role,
      full_name: data.full_name || null,
      email: data.email,
      phone: data.phone || null,
      business_name: data.business_name || null,
      business_description: data.business_description || null
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create user profile: ${error.message}`);
  }

  return profile;
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Not found
    }
    throw new Error(`Failed to get user profile: ${error.message}`);
  }

  return data;
};

export const updateUserProfile = async (
  userId: string,
  updates: Partial<CreateUserProfileDto>
): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update user profile: ${error.message}`);
  }

  return data;
};

