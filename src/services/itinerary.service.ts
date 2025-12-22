import { supabase } from '../config/database';
import { Itinerary, CreateItineraryDto, UpdateItineraryDto } from '../types/itinerary.types';

export const createItinerary = async (
  userId: string,
  data: CreateItineraryDto,
  itineraryData: any
): Promise<Itinerary> => {
  const { data: itinerary, error } = await supabase
    .from('itineraries')
    .insert({
      user_id: userId,
      title: data.title || `Sikkim Trip - ${new Date().toLocaleDateString()}`,
      prompt: data.prompt,
      itinerary_data: itineraryData,
      is_business: false
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create itinerary: ${error.message}`);
  }

  return itinerary;
};

export const getItineraryById = async (itineraryId: string): Promise<Itinerary | null> => {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .eq('id', itineraryId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Failed to get itinerary: ${error.message}`);
  }

  return data;
};

export const getUserItineraries = async (userId: string): Promise<Itinerary[]> => {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to get itineraries: ${error.message}`);
  }

  return data || [];
};

export const updateItinerary = async (
  itineraryId: string,
  updates: UpdateItineraryDto
): Promise<Itinerary> => {
  const { data, error } = await supabase
    .from('itineraries')
    .update(updates)
    .eq('id', itineraryId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update itinerary: ${error.message}`);
  }

  return data;
};

export const deleteItinerary = async (itineraryId: string): Promise<void> => {
  const { error } = await supabase
    .from('itineraries')
    .delete()
    .eq('id', itineraryId);

  if (error) {
    throw new Error(`Failed to delete itinerary: ${error.message}`);
  }
};

export const updateBusinessInfo = async (
  itineraryId: string,
  businessInfo: { business_name: string; price: number; business_notes?: string }
): Promise<Itinerary> => {
  const { data, error } = await supabase
    .from('itineraries')
    .update({
      is_business: true,
      business_name: businessInfo.business_name,
      price: businessInfo.price,
      business_notes: businessInfo.business_notes || null
    })
    .eq('id', itineraryId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update business info: ${error.message}`);
  }

  return data;
};

