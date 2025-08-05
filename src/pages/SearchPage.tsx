import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { Article } from '../types/blog';
import { supabase } from '../lib/supabase';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const searchArticles = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select(`
          *,
          author:user_profiles(display_name, avatar_url),
          category:categories(name, slug),
          tags:article_tags(tag:tags(id, name, slug))
        `)
        .eq('published', true)
        .or(`title.ilike.%${query}%,content.ilike.%${query}%,excerpt.ilike.%${query}%`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const articlesWithTags = data?.map(article => ({
        ...article,
        tags: article.tags?.map((t: any) => t.tag) || []
      })) || [];

      setArticles(articlesWithTags);

    } catch (error) {
      console.error('Error searching articles:', error);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (query) {
      searchArticles();
    } else {
      setArticles([]);
      setLoading(false);
    }
  }, [query, searchArticles]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-12 bg-gray-800 rounded w-1/3 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-gray-900 rounded-lg p-6">
                  <div className="h-48 bg-gray-800 rounded mb-4"></div>
                  <div className="h-4 bg-gray-800 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-800 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search Header */}
        <div className="flex items-center mb-8">
          <Search className="h-8 w-8 text-blue-400 mr-3" />
          <div>
            <h1 className="text-3xl font-bold text-white">
              Search Results
            </h1>
            {query && (
              <p className="text-gray-400 mt-1">
                {articles.length} result{articles.length !== 1 ? 's' : ''} for "{query}"
              </p>
            )}
          </div>
        </div>

        {/* Results */}
        {!query ? (
          <div className="text-center py-16">
            <Search className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Enter a search term to find articles</p>
          </div>
        ) : articles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Search className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg mb-2">
              No articles found for "{query}"
            </p>
            <p className="text-gray-500">
              Try adjusting your search terms or browse our categories
            </p>
          </div>
        )}
      </div>
    </div>
  );
}