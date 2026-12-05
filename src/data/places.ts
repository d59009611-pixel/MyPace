export type Category = 'Coffee' | 'Food' | 'Photo spot' | 'Shopping' | 'Beauty';
export type Mood = 'Cozy' | 'Romantic' | 'Aesthetic' | 'Luxury' | 'Night' | 'Study' | 'Friends';
export type PriceLevel = '$' | '$$' | '$$$';
export type PlaceStatus = 'pending' | 'approved' | 'rejected';

export type Place = {
  id: string;
  owner_id?: string;
  user_id?: string;
  name: string;
  description: string;
  address: string;
  district: string;
  hours: string;
  instagram_url?: string | null;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  image_urls: string[];
  category: Category;
  moods: Mood[];
  price_level: PriceLevel;
  status: PlaceStatus;
  rating_avg?: number;
  rating_count?: number;
  created_at?: string;
};

export type Review = {
  id: string;
  place_id: string;
  user_id?: string;
  author_name: string;
  author_avatar_url?: string;
  rating: number;
  comment: string;
  helpful_count?: number;
  not_helpful_count?: number;
  created_at: string;
};

export const categories: Category[] = ['Coffee', 'Food', 'Photo spot', 'Shopping', 'Beauty'];
export const moods: Mood[] = ['Cozy', 'Romantic', 'Aesthetic', 'Luxury', 'Night', 'Study', 'Friends'];

export const seedPlaces: Place[] = [];
