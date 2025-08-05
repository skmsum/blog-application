import React, { useState, useEffect, useCallback } from 'react';
import { MessageCircle, Reply, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Comment } from '../types/blog';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

interface CommentsSectionProps {
  articleId: string;
}

export function CommentsSection({ articleId }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const { user, profile } = useAuth();

  const fetchComments = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          author:user_profiles(display_name, avatar_url)
        `)
        .eq('article_id', articleId)
        .is('parent_id', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch replies for each comment
      const commentsWithReplies = await Promise.all(
        data.map(async (comment) => {
          const { data: replies, error: repliesError } = await supabase
            .from('comments')
            .select(`
              *,
              author:user_profiles(display_name, avatar_url)
            `)
            .eq('parent_id', comment.id)
            .order('created_at', { ascending: true });

          if (repliesError) throw repliesError;

          return { ...comment, replies };
        })
      );

      setComments(commentsWithReplies);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast.error('Failed to load comments');
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    try {
      const { error } = await supabase
        .from('comments')
        .insert([
          {
            article_id: articleId,
            author_id: user.id,
            content: newComment.trim(),
          }
        ]);

      if (error) throw error;

      toast.success('Comment added successfully!');
      setNewComment('');
      fetchComments();
    } catch (error) {
      console.error('Error adding comment:', error);
      toast.error('Failed to add comment');
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!user || !replyContent.trim()) return;

    try {
      const { error } = await supabase
        .from('comments')
        .insert([
          {
            article_id: articleId,
            author_id: user.id,
            content: replyContent.trim(),
            parent_id: parentId,
          }
        ]);

      if (error) throw error;

      toast.success('Reply added successfully!');
      setReplyContent('');
      setReplyingTo(null);
      fetchComments();
    } catch (error) {
      console.error('Error adding reply:', error);
      toast.error('Failed to add reply');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('author_id', user.id);

      if (error) throw error;

      toast.success('Comment deleted successfully!');
      fetchComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Failed to delete comment');
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-700 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-700 rounded"></div>
            <div className="h-3 bg-gray-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
      <div className="flex items-center mb-6">
        <MessageCircle className="h-6 w-6 text-blue-400 mr-2" />
        <h3 className="text-xl font-bold text-white">
          Comments ({comments.length})
        </h3>
      </div>

      {/* Add Comment Form */}
      {user ? (
        <form onSubmit={handleSubmitComment} className="mb-8">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            rows={4}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={!newComment.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Post Comment
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 p-4 bg-gray-800 border border-gray-600 rounded-lg text-center">
          <p className="text-gray-300 mb-3">Sign in to join the conversation</p>
          <a
            href="/auth"
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors inline-block"
          >
            Sign In
          </a>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {comments.map((comment) => (
          <div key={comment.id} className="border-b border-gray-700 pb-6 last:border-b-0">
            {/* Main Comment */}
            <div className="flex space-x-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                  {comment.author?.avatar_url ? (
                    <img 
                      src={comment.author.avatar_url} 
                      alt={comment.author.display_name}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <span className="text-white font-medium">
                      {comment.author?.display_name?.charAt(0) || 'A'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="font-medium text-white">
                    {comment.author?.display_name}
                  </span>
                  <span className="text-gray-400 text-sm">
                    {format(new Date(comment.created_at), 'MMM d, yyyy at h:mm a')}
                  </span>
                </div>

                <p className="text-gray-300 mb-3 leading-relaxed">
                  {comment.content}
                </p>

                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                    className="flex items-center space-x-1 text-gray-400 hover:text-blue-400 transition-colors"
                  >
                    <Reply className="h-4 w-4" />
                    <span>Reply</span>
                  </button>

                  {user?.id === comment.author_id && (
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="flex items-center space-x-1 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {/* Reply Form */}
                {replyingTo === comment.id && user && (
                  <form 
                    onSubmit={(e) => handleSubmitReply(e, comment.id)}
                    className="mt-4"
                  >
                    <textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Write a reply..."
                      rows={3}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                    <div className="mt-2 flex space-x-2">
                      <button
                        type="submit"
                        disabled={!replyContent.trim()}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white text-sm font-medium py-1 px-3 rounded transition-colors"
                      >
                        Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyContent('');
                        }}
                        className="bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium py-1 px-3 rounded transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Replies */}
            {comment.replies && comment.replies.length > 0 && (
              <div className="ml-14 mt-4 space-y-4">
                {comment.replies.map((reply) => (
                  <div key={reply.id} className="flex space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                        {reply.author?.avatar_url ? (
                          <img 
                            src={reply.author.avatar_url} 
                            alt={reply.author.display_name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <span className="text-white text-sm font-medium">
                            {reply.author?.display_name?.charAt(0) || 'A'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-white text-sm">
                          {reply.author?.display_name}
                        </span>
                        <span className="text-gray-400 text-xs">
                          {format(new Date(reply.created_at), 'MMM d, yyyy at h:mm a')}
                        </span>
                      </div>

                      <p className="text-gray-300 text-sm leading-relaxed mb-2">
                        {reply.content}
                      </p>

                      {user?.id === reply.author_id && (
                        <button
                          onClick={() => handleDeleteComment(reply.id)}
                          className="flex items-center space-x-1 text-gray-400 hover:text-red-400 transition-colors text-xs"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {comments.length === 0 && (
          <div className="text-center py-8">
            <MessageCircle className="h-12 w-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No comments yet. Be the first to share your thoughts!</p>
          </div>
        )}
      </div>
    </div>
  );
}