import { supabase } from '../config/database';
import {
  SharedItinerary,
  ShareItineraryDto,
  SharedItineraryWithDetails
} from '../types/sharing.types';

export const shareItinerary = async (
  agentId: string,
  data: ShareItineraryDto
): Promise<SharedItinerary> => {
  // Verify the itinerary belongs to the agent
  const { data: itinerary, error: itineraryError } = await supabase
    .from('itineraries')
    .select('user_id')
    .eq('id', data.itinerary_id)
    .single();

  if (itineraryError || !itinerary) {
    throw new Error('Itinerary not found');
  }

  if (itinerary.user_id !== agentId) {
    throw new Error('You can only share your own itineraries');
  }

  // Verify traveler exists and is actually a traveler
  const { data: traveler, error: travelerError } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', data.traveler_id)
    .single();

  if (travelerError || !traveler) {
    throw new Error('Traveler not found');
  }

  if (traveler.role !== 'traveler') {
    throw new Error('Can only share with travelers');
  }

  // Check if already shared
  const { data: existing } = await supabase
    .from('shared_itineraries')
    .select('id')
    .eq('itinerary_id', data.itinerary_id)
    .eq('traveler_id', data.traveler_id)
    .single();

  if (existing) {
    throw new Error('Itinerary already shared with this traveler');
  }

  const { data: shared, error } = await supabase
    .from('shared_itineraries')
    .insert({
      itinerary_id: data.itinerary_id,
      agent_id: agentId,
      traveler_id: data.traveler_id,
      status: 'pending',
      last_modified_by: agentId
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to share itinerary: ${error.message}`);
  }

  return shared;
};

export const getSharedItinerariesForAgent = async (
  agentId: string
): Promise<SharedItineraryWithDetails[]> => {
  const { data, error } = await supabase
    .from('shared_itineraries')
    .select(`
      *,
      itinerary:itineraries (
        id,
        title,
        itinerary_data,
        business_name,
        price,
        business_notes
      ),
      agent:user_profiles!shared_itineraries_agent_id_fkey (
        id,
        full_name,
        business_name
      )
    `)
    .eq('agent_id', agentId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to get shared itineraries: ${error.message}`);
  }

  return data as any;
};

export const getSharedItinerariesForTraveler = async (
  travelerId: string
): Promise<SharedItineraryWithDetails[]> => {
  const { data, error } = await supabase
    .from('shared_itineraries')
    .select(`
      *,
      itinerary:itineraries (
        id,
        title,
        itinerary_data,
        business_name,
        price,
        business_notes
      ),
      agent:user_profiles!shared_itineraries_agent_id_fkey (
        id,
        full_name,
        business_name
      )
    `)
    .eq('traveler_id', travelerId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to get shared itineraries: ${error.message}`);
  }

  return data as any;
};

export const acceptSharedItinerary = async (
  sharedId: string,
  travelerId: string
): Promise<SharedItinerary> => {
  // Verify the shared itinerary belongs to the traveler
  const { data: shared, error: fetchError } = await supabase
    .from('shared_itineraries')
    .select('traveler_id')
    .eq('id', sharedId)
    .single();

  if (fetchError || !shared) {
    throw new Error('Shared itinerary not found');
  }

  if (shared.traveler_id !== travelerId) {
    throw new Error('Unauthorized');
  }

  const { data: updated, error } = await supabase
    .from('shared_itineraries')
    .update({
      status: 'accepted',
      last_modified_by: travelerId
    })
    .eq('id', sharedId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to accept shared itinerary: ${error.message}`);
  }

  return updated;
};

export const updateSharedItinerary = async (
  sharedId: string,
  userId: string,
  itineraryUpdates: any
): Promise<void> => {
  // Get the shared itinerary
  const { data: shared, error: fetchError } = await supabase
    .from('shared_itineraries')
    .select('itinerary_id, agent_id, traveler_id')
    .eq('id', sharedId)
    .single();

  if (fetchError || !shared) {
    throw new Error('Shared itinerary not found');
  }

  // Verify user is either agent or traveler
  if (shared.agent_id !== userId && shared.traveler_id !== userId) {
    throw new Error('Unauthorized');
  }

  // Update the main itinerary
  const { error: updateError } = await supabase
    .from('itineraries')
    .update(itineraryUpdates)
    .eq('id', shared.itinerary_id);

  if (updateError) {
    throw new Error(`Failed to update itinerary: ${updateError.message}`);
  }

  // Update shared itinerary status and last_modified_by
  const { error: sharedError } = await supabase
    .from('shared_itineraries')
    .update({
      status: 'modified',
      last_modified_by: userId
    })
    .eq('id', sharedId);

  if (sharedError) {
    throw new Error(`Failed to update shared itinerary: ${sharedError.message}`);
  }
};

