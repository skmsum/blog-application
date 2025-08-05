import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, User, Eye, Clock, ArrowLeft, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { Article } from '../types/blog';
import { CommentsSection } from '../components/CommentsSection';
import { SocialShare } from '../components/SocialShare';
import { ArticleCard } from '../components/ArticleCard';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { readingTime } from '../utils/slugify';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const { user, profile, isEditor } = useAuth();

  const fetchArticle = useCallback(async () => {
    if (!slug) return;

    try {
      const { data, error } = await supabase
        .from('articles')
        .select(`
          *,
          author:user_profiles(display_name, avatar_url, bio),
          category:categories(name, slug),
          tags:article_tags(tag:tags(id, name, slug))
        `)
        .eq('slug', slug)
        .eq('published', true)
        .single();

      if (error) throw error;

      const articleWithTags = {
        ...data,
        tags: data.tags?.map((t: any) => t.tag) || []
      };

      setArticle(articleWithTags);

      // Increment view count
      await supabase
        .from('articles')
        .update({ view_count: data.view_count + 1 })
        .eq('id', data.id);

      // Fetch related articles
      if (data.category_id) {
        const { data: related, error: relatedError } = await supabase
          .from('articles')
          .select(`
            *,
            author:user_profiles(display_name, avatar_url),
            category:categories(name, slug)
          `)
          .eq('category_id', data.category_id)
          .eq('published', true)
          .neq('id', data.id)
          .limit(3)
          .order('created_at', { ascending: false });

        if (!relatedError && related) {
          setRelatedArticles(related);
        }
      }

    } catch (error) {
      console.error('Error fetching article:', error);
      navigate('/404');
    } finally {
      setLoading(false);
    }
  }, [slug, navigate]);

  useEffect(() => {
    if (slug) {
      fetchArticle();
    }
  }, [slug, fetchArticle]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-800 rounded w-1/4 mb-4"></div>
            <div className="h-12 bg-gray-800 rounded w-3/4 mb-6"></div>
            <div className="h-64 bg-gray-800 rounded mb-6"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-800 rounded"></div>
              <div className="h-4 bg-gray-800 rounded w-5/6"></div>
              <div className="h-4 bg-gray-800 rounded w-4/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Article Not Found</h1>
          <p className="text-gray-400 mb-6">The article you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const currentUrl = window.location.href;

  return (
    <div className="min-h-screen bg-black">
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>

        {/* Article Header */}
        <header className="mb-8">
          {/* Category */}
          {article.category && (
            <div className="mb-4">
              <Link
                to={`/category/${article.category.slug}`}
                className="inline-block bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                {article.category.name}
              </Link>
            </div>
          )}

          {/* Title and Edit Button */}
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight flex-1 mr-4">
              {article.title}
            </h1>
            {(isEditor || user?.id === article.author_id) && (
              <Link
                to={`/admin/articles/edit/${article.id}`}
                className="flex items-center bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg transition-colors"
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Link>
            )}
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-6 text-gray-400 mb-6">
            <div className="flex items-center space-x-2">
              <User className="h-4 w-4" />
              <span>{article.author?.display_name}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>{format(new Date(article.created_at), 'MMMM d, yyyy')}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4" />
              <span>{readingTime(article.content)} min read</span>
            </div>
            <div className="flex items-center space-x-2">
              <Eye className="h-4 w-4" />
              <span>{article.view_count} views</span>
            </div>
          </div>

          {/* Featured Image */}
          {article.featured_image && (
            <div className="mb-8">
              <img
                src={article.featured_image}
                alt={article.title}
                className="w-full h-96 object-cover rounded-lg"
              />
            </div>
          )}
        </header>

        {/* Article Content */}
        <div className="prose prose-invert prose-lg max-w-none mb-12">
          <div 
            className="text-gray-300 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: article.content.replace(/\n/g, '<br />') }}
          />
        </div>

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-white mb-3">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/tag/${tag.slug}`}
                  className="bg-gray-800 text-gray-300 px-3 py-1 rounded-full text-sm hover:bg-gray-700 hover:text-white transition-colors"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Author Bio */}
        {article.author && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 mb-8">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center">
                  {article.author.avatar_url ? (
                    <img 
                      src={article.author.avatar_url} 
                      alt={article.author.display_name}
                      className="w-16 h-16 rounded-full"
                    />
                  ) : (
                    <span className="text-white text-xl font-medium">
                      {article.author.display_name.charAt(0)}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  About {article.author.display_name}
                </h3>
                <p className="text-gray-300">
                  {article.author.bio || 'Technology enthusiast and writer.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Social Share */}
        <div className="mb-8">
          <SocialShare 
            title={article.title}
            url={currentUrl}
            excerpt={article.excerpt}
          />
        </div>

        {/* Comments */}
        <CommentsSection articleId={article.id} />
      </article>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-gray-800">
          <h2 className="text-3xl font-bold text-white mb-8">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {relatedArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}