import React, { useState } from "react";
import { User } from "../types";
import { X, UserPlus, LogIn, Users } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  currentUser: User | null;
  onSelectUser: (user: User) => void;
  onRegisterSuccess: (newUser: User) => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  users,
  currentUser,
  onSelectUser,
  onRegisterSuccess,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<"switch" | "register">("switch");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  // Preset avatars for fun registration
  const avatarPresets = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Creative",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Nala",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Lucky",
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !name.trim()) {
      setError("Username and Name are required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          name: name.trim(),
          bio: bio.trim(),
          avatarUrl: avatarUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to register");
      }

      onRegisterSuccess(data);
      setUsername("");
      setName("");
      setBio("");
      setAvatarUrl("");
      onClose();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-gray-700" />
            <h3 className="text-lg font-semibold font-display text-gray-900">
              {activeTab === "switch" ? "Switch Active Profile" : "Create New Account"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50/20">
          <button
            onClick={() => {
              setActiveTab("switch");
              setError("");
            }}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === "switch"
                ? "border-black text-black"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Select Profile
          </button>
          <button
            onClick={() => {
              setActiveTab("register");
              setError("");
            }}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === "register"
                ? "border-black text-black"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Register User
          </button>
        </div>

        {/* Content area with scrolling */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {activeTab === "switch" ? (
            <div className="space-y-3">
              <p className="text-xs text-gray-500 mb-2">
                Click any profile to instantly switch active sessions and act as that user (test likes, comments, and follows!).
              </p>
              
              <div className="grid grid-cols-1 gap-2 max-h-[320px] overflow-y-auto pr-1">
                {users.map((u) => {
                  const isActive = currentUser?.id === u.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        onSelectUser(u);
                        onClose();
                      }}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                        isActive
                          ? "border-black bg-black/[0.02] ring-1 ring-black"
                          : "border-gray-200 hover:border-gray-400 hover:bg-gray-50"
                      }`}
                    >
                      <img
                        src={u.avatarUrl}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover border border-gray-100"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm text-gray-900 truncate">
                            {u.name}
                          </span>
                          {isActive && (
                            <span className="text-[10px] bg-black text-white px-2 py-0.5 rounded-full font-medium">
                              Active
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 block truncate">
                          @{u.username}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. wanderlust_sam"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s+/g, "_").toLowerCase())}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Only lowercase letters, numbers, and underscores are allowed.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sam Winchester"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
                  Short Bio
                </label>
                <textarea
                  placeholder="Tell us about yourself..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Choose Profile Picture
                </label>
                
                {/* Avatar Presets Selection */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {avatarPresets.map((presetUrl) => {
                    const isSelected = avatarUrl === presetUrl;
                    return (
                      <button
                        type="button"
                        key={presetUrl}
                        onClick={() => setAvatarUrl(presetUrl)}
                        className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all ${
                          isSelected ? "border-black scale-105" : "border-transparent hover:scale-102"
                        }`}
                      >
                        <img
                          src={presetUrl}
                          alt="avatar option"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Or enter URL:</span>
                  <input
                    type="url"
                    placeholder="https://example.com/avatar.jpg"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="flex-1 px-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 bg-black text-white hover:bg-gray-900 font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer disabled:bg-gray-400"
              >
                {loading ? "Registering..." : "Register & Sign In"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
