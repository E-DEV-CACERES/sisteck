import { PostType } from './post.model';

export interface Template {
  id: string;
  type: PostType;
  name: string;
  description: string;
  examples: string[];
  suggestedHashtags: string[];
  bestTime: string;
  cta: string;
  tone: string;
}
