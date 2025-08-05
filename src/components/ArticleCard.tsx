import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, User, Eye, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { Article } from '../types/blog';
import { readingTime } from '../utils/slugify';

interface ArticleCardProps {
  article: Article;
  featured?: boolean;
}

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const cardClass = featured
    ? "bg-gray-900 border border-gray-700 rounded-lg overflow-hidden hover:border-gray-600 transition-all duration-300 transform hover:scale-105"
    : "bg-gray-900 border border-gray-700 rounded-lg overflow-hidden hover:border-gray-600 transition-all duration-300";

  return (
    <article className={cardClass}>
      {/* Featured Image */}
      {article.featured_image && (
        <div className={`relative overflow-hidden ${featured ? 'h-64' : 'h-48'}`}>
          <img
            src={article.featured_image}
            alt={article.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          {featured && (
            <div className="absolute top-4 left-4">
              <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                Featured
              </span>
            </div>
          )}
        </div>
      )}

      <div className="p-6">
        {/* Category */}
        {article.category && (
          <div className="mb-3">
            <Link
              to={`/category/${article.category.slug}`}
              className="inline-block bg-gray-800 text-blue-400 px-3 py-1 rounded-full text-sm font-medium hover:bg-gray-700 transition-colors"
            >
              {article.category.name}
            </Link>
          </div>
        )}

        {/* Title */}
        <h2 className={`font-bold text-white mb-3 hover:text-blue-400 transition-colors ${
          featured ? 'text-2xl' : 'text-xl'
        }`}>
          <Link to={`/article/${article.slug}`}>
            {article.title}
          </Link>
        </h2>

        {/* Excerpt */}
        <p className="text-gray-300 mb-4 leading-relaxed">
          {article.excerpt}
        </p>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
          <div className="flex items-center space-x-1">
            <User className="h-4 w-4" />
            <span>{article.author?.display_name || 'Anonymous'}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Calendar className="h-4 w-4" />
            <span>{format(new Date(article.created_at), 'MMM d, yyyy')}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="h-4 w-4" />
            <span>{readingTime(article.content || '')} min read</span>
          </div>
          <div className="flex items-center space-x-1">
            <Eye className="h-4 w-4" />
            <span>{article.view_count || 0} views</span>
          </div>
        </div>

        {/* Tags */}
        {article.tags && Array.isArray(article.tags) && article.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/tag/${tag.slug}`}
                className="bg-gray-800 text-gray-300 px-2 py-1 rounded text-xs hover:bg-gray-700 hover:text-white transition-colors"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}