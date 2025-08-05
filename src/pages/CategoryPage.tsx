import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { Article, Category } from '../types/blog';
import { supabase } from '../lib/supabase';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategoryAndArticles = useCallback(async () => {
    if (!slug) return;

    try {
      // Fetch category
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .single();

      if (categoryError) throw categoryError;
      setCategory(categoryData);

      // Fetch articles in this category
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select(`
          *,
          author:user_profiles(display_name, avatar_url),
          category:categories(name, slug),
          tags:article_tags(tag:tags(id, name, slug))
        `)
        .eq('category_id', categoryData.id)
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      const articlesWithTags = articlesData?.map(article => ({
        ...article,
        tags: article.tags?.map((t: any) => t.tag) || []
      })) || [];

      setArticles(articlesWithTags);

    } catch (error) {
      console.error('Error fetching category data:', error);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (slug) {
      fetchCategoryAndArticles();
    }
  }, [slug, fetchCategoryAndArticles]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-12 bg-gray-800 rounded w-1/3 mb-4"></div>
            <div className="h-6 bg-gray-800 rounded w-1/2 mb-8"></div>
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

  if (!category) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Category Not Found</h1>
          <p className="text-gray-400">The category you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Category Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              {category.description}
            </p>
          )}
        </div>

        {/* Articles Grid */}
        {articles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              No articles found in this category yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}