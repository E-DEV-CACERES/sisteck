export interface HashtagSet {
  id: string;
  topic: string;
  hashtags: string[];
  category: string;
  popularity: 'alta' | 'media' | 'baja';
}
