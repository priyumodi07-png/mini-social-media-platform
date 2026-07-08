import React, { useState } from "react";
import { X, Image, Sparkles } from "lucide-react";
import { User } from "../types";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onPostCreated: (newPost: any) => void;
}

export default function CreatePostModal({
  isOpen,
  onClose,
  currentUser,
  onPostCreated,
}: CreatePostModalProps) {
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  // Curated high quality photography presets
  const imagePresets = [
    {
      id: "preset-nature",
      name: "🌲 Forest Lake",
      url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&auto=format&fit=crop&q=80",
    },
    {
      id: "preset-code",
      name: "💻 Developer setup",
      url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",
    },
    {
      id: "preset-food",
      name: "🍜 Chili Ramen",
      url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&auto=format&fit=crop&q=80",
    },
    {
      id: "preset-design",
      name: "☀️ Minimalist Loft",
      url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&auto=format&fit=crop&q=80",
    },
    {
      id: "preset-coffee",
      name: "☕ Morning Coffee",
      url: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&auto=format&fit=crop&q=80",
    },
    {
      id: "preset-neon",
      name: "🌆 Tokyo Lights",
      url: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!text.trim()) {
      setError("Please write some text for your post");
      return;
    }
    if (!currentUser) {
      setError("You must be logged in to create posts");
      return;
    }

    setLoading(true);
    const finalImageUrl = selectedPreset || imageUrl.trim() || undefined;

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          text: text.trim(),
          imageUrl: finalImageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create post");
      }

      onPostCreated(data);
      setText("");
      setImageUrl("");
      setSelectedPreset(null);
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to submit post");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gray-700" />
            <h3 className="text-lg font-semibold font-display text-gray-900">
              Create New Post
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* User info */}
          {currentUser && (
            <div className="flex items-center gap-3 mb-4">
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-9 h-9 rounded-full object-cover border"
                referrerPolicy="no-referrer"
              />
              <div>
                <span className="text-sm font-semibold text-gray-900 block leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-xs text-gray-400">
                  Publishing as @{currentUser.username}
                </span>
              </div>
            </div>
          )}

          {/* Text Input */}
          <textarea
            required
            rows={4}
            placeholder="What's on your mind? Share an update, a thought, or an adventure..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full border-0 focus:ring-0 p-0 text-base text-gray-800 placeholder-gray-400 resize-none min-h-[100px] mb-4 outline-none"
          />

          {/* Image Selection Block */}
          <div className="border-t border-gray-100 pt-4 mt-auto">
            <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1">
              <Image className="w-3.5 h-3.5" />
              Add a Photo (Optional)
            </span>

            {/* Presets Gallery */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              {imagePresets.map((preset) => {
                const isSelected = selectedPreset === preset.url;
                return (
                  <button
                    type="button"
                    key={preset.id}
                    onClick={() => {
                      setSelectedPreset(isSelected ? null : preset.url);
                      setImageUrl("");
                    }}
                    className={`relative rounded-xl overflow-hidden aspect-video border-2 transition-all ${
                      isSelected ? "border-black scale-102 shadow-sm" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-end p-1.5">
                      <span className="text-[10px] font-medium text-white block truncate w-full">
                        {preset.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Manual URL Input */}
            {!selectedPreset && (
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  placeholder="Or paste an image URL (Unsplash, Imgur, etc.)"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                />
              </div>
            )}
          </div>

          {/* Image Preview */}
          {(selectedPreset || imageUrl) && (
            <div className="relative mt-4 rounded-xl overflow-hidden aspect-video border border-gray-100 bg-gray-50 group">
              <img
                src={selectedPreset || imageUrl}
                alt="Upload preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as any).src = "https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=800&auto=format&fit=crop&q=80";
                }}
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset(null);
                  setImageUrl("");
                }}
                className="absolute top-2 right-2 bg-black/70 text-white p-1 rounded-full hover:bg-black transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-black text-white hover:bg-gray-900 font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer disabled:bg-gray-400"
          >
            {loading ? "Publishing Post..." : "Share Post"}
          </button>
        </form>
      </div>
    </div>
  );
}
