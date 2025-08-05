import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Eye, EyeOff, Calendar, User } from 'lucide-react';
import { format } from 'date-fns';
import { Article, Category } from '../types/blog';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export function AdminPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');
  const { user, profile, isEditor, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      // Fetch articles with author and category info
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select(`
          *,
          author:user_profiles(display_name),
          category:categories(name, slug)
        `)
        .order('created_at', { ascending: false });

      if (articlesError) {
        console.error('Articles fetch error:', {
          message: articlesError.message,
          details: articlesError.details,
          hint: articlesError.hint,
          code: articlesError.code,
        });
        throw new Error(`Articles fetch error: ${articlesError.message}`);
      }
      console.log('Fetched articles:', articlesData);
      setArticles(articlesData || []);

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (categoriesError) {
        console.error('Categories fetch error:', {
          message: categoriesError.message,
          details: categoriesError.details,
          hint: categoriesError.hint,
          code: categoriesError.code,
        });
        throw new Error(`Categories fetch error: ${categoriesError.message}`);
      }
      console.log('Fetched categories:', categoriesData);
      setCategories(categoriesData || []);

    } catch (error: any) {
      console.error('Error fetching admin data:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      toast.error(`Failed to load admin data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only redirect if we're sure the user is not an editor (not during auth loading)
    if (!isEditor && !authLoading) {
      navigate('/');
      return;
    }

    // Only fetch data if user is an editor
    if (isEditor) {
      fetchData();
    }
  }, [isEditor, navigate, fetchData, authLoading]);

  const togglePublished = async (articleId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ published: !currentStatus })
        .eq('id', articleId);

      if (error) throw error;

      toast.success(`Article ${!currentStatus ? 'published' : 'unpublished'} successfully!`);
      fetchData();
    } catch (error) {
      console.error('Error updating article:', error);
      toast.error('Failed to update article');
    }
  };

  const deleteArticle = async (articleId: string) => {
    if (!confirm('Are you sure you want to delete this article? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('articles')
        .delete()
        .eq('id', articleId);

      if (error) throw error;

      toast.success('Article deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Error deleting article:', error);
      toast.error('Failed to delete article');
    }
  };

  const filteredArticles = articles.filter(article => {
    if (filter === 'published') return article.published;
    if (filter === 'draft') return !article.published;
    if (filter === 'featured') return article.featured;
    return true;
  });

  // Show loading while auth is being determined
  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Checking permissions...</p>
        </div>
      </div>
    );
  }

  // Redirect if not an editor
  if (!isEditor) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-800 rounded w-1/4 mb-8"></div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-800 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <h1 className="text-3xl font-bold text-white mb-4 sm:mb-0">
            Admin Panel
          </h1>
          <div className="flex space-x-4">
            <Link
              to="/admin/articles/new"
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Article
            </Link>
            <Link
              to="/admin/categories"
              className="bg-gray-700 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Manage Categories
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex space-x-1 bg-gray-900 rounded-lg p-1 w-fit">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              All ({articles.length})
            </button>
            <button
              onClick={() => setFilter('published')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === 'published'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Published ({articles.filter(a => a.published).length})
            </button>
            <button
              onClick={() => setFilter('draft')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === 'draft'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Drafts ({articles.filter(a => !a.published).length})
            </button>
            <button
              onClick={() => setFilter('featured')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === 'featured'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Featured ({articles.filter(a => a.featured).length})
            </button>
          </div>
        </div>

        {/* Articles Table */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Article
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {filteredArticles.map((article) => (
                  <tr key={article.id} className="hover:bg-gray-800 transition-colors">
                    <td className="px-6 py-4">
                      {console.log('Article featured:', article.featured)}
                      <div className="flex items-center">
                        {article.featured_image && (
                          <img
                            src={article.featured_image}
                            alt=""
                            className="h-10 w-10 rounded object-cover mr-3"
                          />
                        )}
                        <div>
                          <Link
                            to={`/article/${article.slug}`}
                            className="font-medium text-white hover:text-blue-400 transition-colors"
                          >
                            {article.title}
                          </Link>
                          {article.featured && (
                            <span className="ml-2 inline-block bg-yellow-600 text-white px-2 py-0.5 rounded text-xs">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {article.author?.display_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      {article.category?.name || 'Uncategorized'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          article.published
                            ? 'bg-green-900 text-green-200'
                            : 'bg-yellow-900 text-yellow-200'
                        }`}
                      >
                        {article.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {format(new Date(article.created_at), 'MMM d, yyyy')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/admin/articles/edit/${article.id}`}
                          className="text-blue-400 hover:text-blue-300 transition-colors"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => togglePublished(article.id, article.published)}
                          className="text-green-400 hover:text-green-300 transition-colors"
                          title={article.published ? 'Unpublish' : 'Publish'}
                        >
                          {article.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => deleteArticle(article.id)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredArticles.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-400">
                {filter === 'all'
                  ? 'No articles found.'
                  : filter === 'featured'
                    ? 'No featured articles found.'
                    : `No ${filter} articles found.`}
              </p>
              <Link
                to="/admin/articles/new"
                className="mt-4 inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Article
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}