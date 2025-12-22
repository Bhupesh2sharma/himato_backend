export interface Activity {
  time: string;
  title: string;
  description: string;
  location: string;
}

export interface Day {
  day: number;
  title: string;
  activities: Activity[];
}

export interface ItineraryData {
  days: Day[];
}

export interface Itinerary {
  id: string;
  user_id: string;
  title: string;
  prompt: string;
  itinerary_data: ItineraryData;
  is_business: boolean;
  business_name: string | null;
  price: number | null;
  business_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateItineraryDto {
  prompt: string;
  title?: string;
}

export interface UpdateItineraryDto {
  title?: string;
  itinerary_data?: ItineraryData;
}

export interface BusinessItineraryDto {
  business_name: string;
  price: number;
  business_notes?: string;
}

