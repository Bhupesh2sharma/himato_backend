export type SharedItineraryStatus = 'pending' | 'accepted' | 'modified';

export interface SharedItinerary {
  id: string;
  itinerary_id: string;
  agent_id: string;
  traveler_id: string;
  status: SharedItineraryStatus;
  last_modified_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShareItineraryDto {
  itinerary_id: string;
  traveler_id: string;
}

export interface SharedItineraryWithDetails extends SharedItinerary {
  itinerary: {
    id: string;
    title: string;
    itinerary_data: any;
    business_name: string | null;
    price: number | null;
    business_notes: string | null;
  };
  agent: {
    id: string;
    full_name: string | null;
    business_name: string | null;
  };
}

