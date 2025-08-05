export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string;
  author_id: string;
  category_id: string | null;
  published: boolean;
  featured: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  author?: {
    display_name: string;
    avatar_url: string;
    bio?: string;
  };
  category?: {
    name: string;
    slug: string;
  };
  tags?: Tag[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Comment {
  id: string;
  article_id: string;
  author_id: string;
  content: string;
  parent_id: string | null;
  created_at: string;
  author?: {
    display_name: string;
    avatar_url: string;
    bio?: string;
  };
  replies?: Comment[];
}