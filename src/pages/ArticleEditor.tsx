import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, Eye, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Article, Category, Tag } from '../types/blog';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { slugify, generateExcerpt } from '../utils/slugify';
import toast from 'react-hot-toast';

interface ArticleFormData {
  title: string;
  content: string;
  excerpt: string;
  featured_image: string;
  category_id: string;
  published: boolean;
  featured: boolean;
  tags: string[];
}

export function ArticleEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = id !== 'new';
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const { user, isEditor, loading: authLoading } = useAuth();

  // Debug logging for ArticleEditor
  console.log('ArticleEditor - Auth state:', {
    user: user?.id,
    isEditor,
    authLoading,
    isEditing,
    id,
  });

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ArticleFormData>({
    defaultValues: {
      title: '',
      content: '',
      excerpt: '',
      featured_image: '',
      category_id: '',
      published: false,
      featured: false,
      tags: [],
    },
    mode: 'onChange',
  });

  const watchTitle = watch('title');
  const watchContent = watch('content');

  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name');

    if (!error && data) {
      setCategories(data);
    }
  }, []);

  const fetchTags = useCallback(async () => {
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .order('name');

    if (!error && data) {
      setTags(data);
    }
  }, []);

  const fetchArticle = useCallback(async () => {
    if (!id) return;

    try {
      const { data, error } = await supabase
        .from('articles')
        .select(`
          *,
          tags:article_tags(tag:tags(id, name, slug))
        `)
        .eq('id', id)
        .single();

      if (error) throw error;

      console.log('Fetched article:', data);
      setValue('title', data.title);
      setValue('content', data.content);
      setValue('excerpt', data.excerpt);
      setValue('featured_image', data.featured_image);
      setValue('category_id', data.category_id || '');
      setValue('published', data.published);
      setValue('featured', data.featured);

      const articleTags = data.tags?.map((t: any) => t.tag.id) || [];
      setSelectedTags(articleTags);

    } catch (error) {
      console.error('Error fetching article:', error);
      toast.error('Failed to load article');
      navigate('/admin');
    }
  }, [id, setValue, navigate]);

  useEffect(() => {
    // Only redirect if we're sure the user is not an editor (not during auth loading)
    if (!isEditor && !authLoading) {
      console.log('ArticleEditor: Redirecting to home - user is not an editor');
      // Add a small delay to prevent immediate redirect
      const timeoutId = setTimeout(() => {
        navigate('/');
      }, 100);

      return () => clearTimeout(timeoutId);
    }

    // Only fetch data if user is an editor
    if (isEditor) {
      console.log('ArticleEditor: User is editor, fetching data');
      fetchCategories();
      fetchTags();

      if (isEditing) {
        fetchArticle();
      }
    }
  }, [isEditing, isEditor, navigate, fetchCategories, fetchTags, fetchArticle, authLoading]);

  useEffect(() => {
    // Auto-generate excerpt if content changes and excerpt is empty
    if (watchContent && !watch('excerpt')) {
      setValue('excerpt', generateExcerpt(watchContent));
    }
  }, [watchContent, setValue, watch]);

  const onSubmit = async (data: ArticleFormData) => {
    console.log('onSubmit called with data:', data);
    console.log('Saving article with featured:', data.featured);

    if (!user) {
      toast.error('You must be logged in to save articles');
      return;
    }

    if (!data.title.trim()) {
      toast.error('Title is required');
      return;
    }

    if (!data.content.trim()) {
      toast.error('Content is required');
      return;
    }

    setLoading(true);

    try {
      const slug = slugify(data.title);
      console.log('Generated slug:', slug);

      if (isEditing && id) {
        // Update existing article
        console.log('Updating existing article:', id);
        const { error } = await supabase
          .from('articles')
          .update({
            title: data.title.trim(),
            slug,
            content: data.content.trim(),
            excerpt: data.excerpt?.trim() || generateExcerpt(data.content),
            featured_image: data.featured_image?.trim() || '',
            category_id: data.category_id || null,
            published: Boolean(data.published),
            featured: Boolean(data.featured),
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);

        if (error) {
          console.error('Update error:', error);
          throw error;
        }

        // Update tags
        await updateArticleTags(id, selectedTags);
        console.log('Article updated successfully');

      } else {
        // Create new article
        console.log('Creating new article');
        const { data: newArticle, error } = await supabase
          .from('articles')
          .insert([
            {
              title: data.title.trim(),
              slug,
              content: data.content.trim(),
              excerpt: data.excerpt?.trim() || generateExcerpt(data.content),
              featured_image: data.featured_image?.trim() || '',
              author_id: user.id,
              category_id: data.category_id || null,
              published: Boolean(data.published),
              featured: Boolean(data.featured),
            },
          ])
          .select()
          .single();

        if (error) {
          console.error('Create error:', error);
          throw error;
        }

        // Add tags
        await updateArticleTags(newArticle.id, selectedTags);
        console.log('Article created successfully:', newArticle.id);
      }

      toast.success(`Article ${isEditing ? 'updated' : 'created'} successfully!`);
      navigate('/admin');

    } catch (error: any) {
      console.error('Error saving article:', error);
      toast.error(error.message || 'Failed to save article');
    } finally {
      setLoading(false);
    }
  };

  const updateArticleTags = async (articleId: string, tagIds: string[]) => {
    try {
      // Remove existing tags
      const { error: deleteError } = await supabase
        .from('article_tags')
        .delete()
        .eq('article_id', articleId);

      if (deleteError) {
        console.error('Error deleting existing tags:', deleteError);
      }

      // Add new tags
      if (tagIds.length > 0) {
        const tagInserts = tagIds.map(tagId => ({
          article_id: articleId,
          tag_id: tagId,
        }));

        const { error: insertError } = await supabase
          .from('article_tags')
          .insert(tagInserts);

        if (insertError) {
          console.error('Error inserting tags:', insertError);
        }
      }
    } catch (error) {
      console.error('Error updating article tags:', error);
    }
  };

  const handleTagToggle = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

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

  // Show loading if user exists but profile is not loaded yet
  if (user && !isEditor) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Loading user profile...</p>
        </div>
      </div>
    );
  }

  // Redirect if not an editor
  if (!isEditor) {
    return null;
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/admin')}
            className="flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin
          </button>

          <h1 className="text-3xl font-bold text-white">
            {isEditing ? 'Edit Article' : 'New Article'}
          </h1>
        </div>

        <form
          onSubmit={(e) => {
            console.log('Form submitted');
            handleSubmit(onSubmit)(e);
          }}
          className="space-y-6"
        >
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Title
            </label>
            <input
              {...register('title', { required: 'Title is required' })}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter article title..."
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-400">{errors.title.message}</p>
            )}
          </div>

          {/* Featured Image */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Featured Image URL
            </label>
            <div className="flex space-x-3">
              <input
                {...register('featured_image')}
                className="flex-1 px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://example.com/image.jpg"
              />
              <button
                type="button"
                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-3 rounded-lg transition-colors flex items-center"
              >
                <Upload className="h-4 w-4 mr-1" />
                Upload
              </button>
            </div>
          </div>

          {/* Category and Tags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Category
              </label>
              <select
                {...register('category_id')}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tags
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto bg-gray-900 border border-gray-600 rounded-lg p-3">
                {tags.map((tag) => (
                  <label key={tag.id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedTags.includes(tag.id)}
                      onChange={() => handleTagToggle(tag.id)}
                      className="rounded border-gray-600 text-blue-600 focus:ring-blue-500 bg-gray-800"
                    />
                    <span className="ml-2 text-sm text-gray-300">{tag.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Excerpt */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Excerpt
            </label>
            <textarea
              {...register('excerpt')}
              rows={3}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Brief description of the article (auto-generated if left empty)..."
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Content
            </label>
            <textarea
              {...register('content', { required: 'Content is required' })}
              rows={20}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Write your article content here..."
            />
            {errors.content && (
              <p className="mt-1 text-sm text-red-400">{errors.content.message}</p>
            )}
          </div>

          {/* Options */}
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center">
              <input
                {...register('published')}
                type="checkbox"
                className="rounded border-gray-600 text-blue-600 focus:ring-blue-500 bg-gray-800"
              />
              <span className="ml-2 text-gray-300">Published</span>
            </label>

            <label className="flex items-center">
              <input
                {...register('featured')}
                type="checkbox"
                className="rounded border-gray-600 text-blue-600 focus:ring-blue-500 bg-gray-800"
              />
              <span className="ml-2 text-gray-300">Featured</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-700">
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center"
              >
                <Save className="h-4 w-4 mr-2" />
                {loading ? 'Saving...' : isEditing ? 'Update Article' : 'Create Article'}
              </button>

              {watchTitle && (
                <button
                  type="button"
                  onClick={() => {
                    // For new articles, show a preview in a new tab with the current form data
                    if (!isEditing) {
                      const previewData = {
                        title: watchTitle,
                        content: watchContent,
                        excerpt: watch('excerpt') || generateExcerpt(watchContent),
                        author: user?.email?.split('@')[0] || 'Author',
                        created_at: new Date().toISOString(),
                      };

                      const previewWindow = window.open('', '_blank');
                      if (previewWindow) {
                        previewWindow.document.write(`
                          <!DOCTYPE html>
                          <html>
                          <head>
                            <title>${previewData.title} - Preview</title>
                            <style>
                              body { 
                                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                                background-color: #000000;
                                color: #ffffff;
                                max-width: 800px;
                                margin: 0 auto;
                                padding: 2rem;
                                line-height: 1.6;
                              }
                              h1 { font-size: 2.5rem; margin-bottom: 1rem; }
                              .meta { color: #9ca3af; margin-bottom: 2rem; }
                              .content { font-size: 1.1rem; }
                              .excerpt { 
                                font-size: 1.2rem; 
                                color: #d1d5db; 
                                margin-bottom: 2rem;
                                font-style: italic;
                              }
                            </style>
                          </head>
                          <body>
                            <h1>${previewData.title}</h1>
                            <div class="meta">
                              By ${previewData.author} • ${new Date(previewData.created_at).toLocaleDateString()}
                            </div>
                            ${previewData.excerpt ? `<div class="excerpt">${previewData.excerpt}</div>` : ''}
                            <div class="content">${previewData.content.replace(/\n/g, '<br />')}</div>
                          </body>
                          </html>
                        `);
                        previewWindow.document.close();
                      }
                    } else {
                      // For existing articles, open the actual article page
                      window.open(`/article/${slugify(watchTitle)}`, '_blank');
                    }
                  }}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}