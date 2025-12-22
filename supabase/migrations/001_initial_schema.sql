-- Enable UUID extension (pgcrypto provides gen_random_uuid())
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create enum types
CREATE TYPE user_role AS ENUM ('traveler', 'travel_agent');
CREATE TYPE shared_status AS ENUM ('pending', 'accepted', 'modified');
CREATE TYPE chat_role AS ENUM ('user', 'model');

-- Create user_profiles table (extends Supabase Auth users)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  full_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  business_name TEXT,
  business_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create itineraries table
CREATE TABLE itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,
  itinerary_data JSONB NOT NULL,
  is_business BOOLEAN DEFAULT FALSE,
  business_name TEXT,
  price DECIMAL(10, 2),
  business_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shared_itineraries table
CREATE TABLE shared_itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id UUID NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
  agent_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  traveler_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  status shared_status DEFAULT 'pending',
  last_modified_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(itinerary_id, traveler_id)
);

-- Create sherpa_chat_history table
CREATE TABLE sherpa_chat_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  response TEXT NOT NULL,
  role chat_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_itineraries_user_id ON itineraries(user_id);
CREATE INDEX idx_itineraries_created_at ON itineraries(created_at DESC);
CREATE INDEX idx_shared_itineraries_agent_id ON shared_itineraries(agent_id);
CREATE INDEX idx_shared_itineraries_traveler_id ON shared_itineraries(traveler_id);
CREATE INDEX idx_shared_itineraries_itinerary_id ON shared_itineraries(itinerary_id);
CREATE INDEX idx_sherpa_chat_history_user_id ON sherpa_chat_history(user_id);
CREATE INDEX idx_sherpa_chat_history_created_at ON sherpa_chat_history(created_at DESC);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_itineraries_updated_at
  BEFORE UPDATE ON itineraries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shared_itineraries_updated_at
  BEFORE UPDATE ON shared_itineraries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE itineraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_itineraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE sherpa_chat_history ENABLE ROW LEVEL SECURITY;

-- user_profiles policies
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON user_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- itineraries policies
CREATE POLICY "Users can view their own itineraries"
  ON itineraries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view shared itineraries"
  ON itineraries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM shared_itineraries
      WHERE shared_itineraries.itinerary_id = itineraries.id
      AND shared_itineraries.traveler_id = auth.uid()
    )
  );

CREATE POLICY "Users can create their own itineraries"
  ON itineraries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own itineraries"
  ON itineraries FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Collaborators can update shared itineraries"
  ON itineraries FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM shared_itineraries
      WHERE shared_itineraries.itinerary_id = itineraries.id
      AND (shared_itineraries.traveler_id = auth.uid() OR shared_itineraries.agent_id = auth.uid())
    )
  );

CREATE POLICY "Users can delete their own itineraries"
  ON itineraries FOR DELETE
  USING (auth.uid() = user_id);

-- shared_itineraries policies
CREATE POLICY "Agents can view their shared itineraries"
  ON shared_itineraries FOR SELECT
  USING (auth.uid() = agent_id);

CREATE POLICY "Travelers can view itineraries shared with them"
  ON shared_itineraries FOR SELECT
  USING (auth.uid() = traveler_id);

CREATE POLICY "Agents can create shared itineraries"
  ON shared_itineraries FOR INSERT
  WITH CHECK (auth.uid() = agent_id);

CREATE POLICY "Agents can update their shared itineraries"
  ON shared_itineraries FOR UPDATE
  USING (auth.uid() = agent_id);

CREATE POLICY "Travelers can update shared itineraries"
  ON shared_itineraries FOR UPDATE
  USING (auth.uid() = traveler_id);

-- sherpa_chat_history policies
CREATE POLICY "Users can view their own chat history"
  ON sherpa_chat_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own chat history"
  ON sherpa_chat_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

