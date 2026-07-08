import React, { useState } from "react";
import { Post, User, Comment } from "../types";
import { Heart, MessageCircle, Send, Plus, Check } from "lucide-react";

interface PostCardProps {
  key?: any;
  post: Post;
  currentUser: User | null;
  onPostUpdated: (updatedPost: Post) => void;
  onUserClicked: (username: string) => void;
  onAuthNeeded: () => void;
  usersList: User[];
  onFollowToggle: (userId: string) => void;
}

export default function PostCard({
  post,
  currentUser,
  onPostUpdated,
  onUserClicked,
  onAuthNeeded,
  usersList,
  onFollowToggle,
}: PostCardProps) {
  const [commentText, setCommentText] = useState("");
  const [commenting, setCommenting] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);

  const handleLike = async () => {
    if (!currentUser) {
      onAuthNeeded();
      return;
    }

    try {
      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id }),
      });

      if (!res.ok) throw new Error("Failed to like post");
      const data = await res.json();

      // Update post state
      onPostUpdated({
        ...post,
        hasLiked: data.hasLiked,
        likesCount: data.likesCount,
        likes: data.likes,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onAuthNeeded();
      return;
    }
    if (!commentText.trim()) return;

    setCommenting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          text: commentText.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed to add comment");
      const newComment = await res.json();

      // Update comments array on post
      onPostUpdated({
        ...post,
        comments: [...post.comments, newComment],
      });
      setCommentText("");
    } catch (err) {
      console.error(err);
    } finally {
      setCommenting(false);
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffSecs < 60) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  // Find if post author is followed by current user
  const authorInList = usersList.find((u) => u.id === post.userId);
  const isFollowingAuthor = authorInList?.isFollowing;
  const isSelf = currentUser?.id === post.userId;

  // Show only 2 comments by default, or all if expanded
  const visibleComments = showAllComments ? post.comments : post.comments.slice(-2);

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden transition-all hover:shadow-md/5">
      {/* Post Author Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onUserClicked(post.author.username)}
            className="block cursor-pointer focus:outline-none"
          >
            <img
              src={post.author.avatarUrl}
              alt={post.author.name}
              className="w-10 h-10 rounded-full object-cover border border-gray-100 hover:scale-102 transition-transform"
              referrerPolicy="no-referrer"
            />
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onUserClicked(post.author.username)}
                className="font-semibold text-sm text-gray-900 hover:underline text-left cursor-pointer focus:outline-none"
              >
                {post.author.name}
              </button>
              <span className="text-gray-300 text-xs">•</span>
              <span className="text-[11px] text-gray-400 font-medium">
                {formatTime(post.createdAt)}
              </span>
            </div>
            <button
              onClick={() => onUserClicked(post.author.username)}
              className="text-xs text-gray-400 block hover:underline text-left cursor-pointer focus:outline-none"
            >
              @{post.author.username}
            </button>
          </div>
        </div>

        {/* Follow/Unfollow Quick Button */}
        {currentUser && !isSelf && (
          <button
            onClick={() => onFollowToggle(post.userId)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              isFollowingAuthor
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                : "bg-black text-white hover:bg-gray-800"
            }`}
          >
            {isFollowingAuthor ? (
              <>
                <Check className="w-3 h-3" />
                Following
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" />
                Follow
              </>
            )}
          </button>
        )}
      </div>

      {/* Post Content */}
      <div className="px-4 pb-3">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap select-text">
          {post.text}
        </p>
      </div>

      {/* Post Image */}
      {post.imageUrl && (
        <div className="border-y border-gray-50 bg-gray-50 max-h-[460px] flex items-center justify-center overflow-hidden">
          <img
            src={post.imageUrl}
            alt="Post media"
            className="w-full object-cover max-h-[460px]"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* Actions (Like/Comment count) */}
      <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-6 bg-gray-50/20">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-xs font-medium transition-all group cursor-pointer ${
            post.hasLiked ? "text-red-500 scale-102" : "text-gray-500 hover:text-red-500"
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform group-hover:scale-110 ${
              post.hasLiked ? "fill-red-500 text-red-500" : ""
            }`}
          />
          <span className="tabular-nums font-semibold">{post.likesCount}</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
          <MessageCircle className="w-4 h-4" />
          <span className="tabular-nums font-semibold">{post.comments.length}</span>
        </div>
      </div>

      {/* Comments Area */}
      <div className="bg-gray-50/40 p-4 space-y-4">
        {/* View all comments trigger */}
        {post.comments.length > 2 && !showAllComments && (
          <button
            onClick={() => setShowAllComments(true)}
            className="text-xs text-gray-500 hover:text-black font-semibold cursor-pointer block"
          >
            View all {post.comments.length} comments
          </button>
        )}

        {post.comments.length > 2 && showAllComments && (
          <button
            onClick={() => setShowAllComments(false)}
            className="text-xs text-gray-500 hover:text-black font-semibold cursor-pointer block"
          >
            Collapse comments
          </button>
        )}

        {/* Comments List */}
        {post.comments.length === 0 ? (
          <p className="text-xs text-gray-400 italic">No comments yet. Be the first to share your thoughts!</p>
        ) : (
          <div className="space-y-3">
            {visibleComments.map((comment) => (
              <div key={comment.id} className="flex gap-2.5 text-xs text-left items-start">
                <button
                  onClick={() => onUserClicked(comment.user.username)}
                  className="block shrink-0 mt-0.5 cursor-pointer focus:outline-none"
                >
                  <img
                    src={comment.user.avatarUrl}
                    alt={comment.user.name}
                    className="w-7 h-7 rounded-full object-cover border"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <div className="flex-1 min-w-0 bg-white px-3 py-2 rounded-xl border border-gray-100 shadow-2xs">
                  <div className="flex items-center justify-between mb-0.5">
                    <button
                      onClick={() => onUserClicked(comment.user.username)}
                      className="font-semibold text-gray-900 hover:underline cursor-pointer focus:outline-none"
                    >
                      {comment.user.name}
                    </button>
                    <span className="text-[10px] text-gray-400">
                      {formatTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-gray-700 leading-normal select-text break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Comment Form */}
        <form onSubmit={handleCommentSubmit} className="flex gap-2 items-center mt-2">
          {currentUser ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              className="w-7 h-7 rounded-full object-cover border shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center shrink-0">
              <span className="text-[9px] text-gray-400">?</span>
            </div>
          )}
          <div className="flex-1 relative flex items-center bg-white border border-gray-200 rounded-xl focus-within:ring-1 focus-within:ring-black focus-within:border-black overflow-hidden px-3">
            <input
              type="text"
              placeholder={currentUser ? "Write a comment..." : "Sign in to join the conversation"}
              disabled={!currentUser}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="w-full py-2 text-xs focus:outline-none bg-transparent"
            />
            <button
              type="submit"
              disabled={commenting || !commentText.trim()}
              className="p-1.5 text-black hover:text-gray-700 hover:scale-105 transition-all disabled:text-gray-300 disabled:scale-100 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </article>
  );
}
