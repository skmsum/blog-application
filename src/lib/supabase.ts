import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

console.log('Supabase configuration:', {
  url: supabaseUrl ? 'Set' : 'Missing',
  key: supabaseAnonKey ? 'Set' : 'Missing'
});

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase configuration. Please check your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      articles: {
        Row: {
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
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          excerpt?: string;
          content?: string;
          featured_image?: string;
          author_id: string;
          category_id?: string | null;
          published?: boolean;
          featured?: boolean;
          view_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          excerpt?: string;
          content?: string;
          featured_image?: string;
          author_id?: string;
          category_id?: string | null;
          published?: boolean;
          featured?: boolean;
          view_count?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string;
          created_at?: string;
        };
      };
      comments: {
        Row: {
          id: string;
          article_id: string;
          author_id: string;
          content: string;
          parent_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          article_id: string;
          author_id: string;
          content: string;
          parent_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          article_id?: string;
          author_id?: string;
          content?: string;
          parent_id?: string | null;
          created_at?: string;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          display_name: string;
          bio?: string;
          avatar_url: string;
          role: string;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          bio?: string;
          avatar_url?: string;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          bio?: string;
          avatar_url?: string;
          role?: string;
          created_at?: string;
        };
      };
    };
  };
};