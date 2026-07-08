import React from "react";
import { User } from "../types";
import { Users, Plus, Check } from "lucide-react";

interface SuggestionsProps {
  users: User[];
  currentUser: User | null;
  onFollowToggle: (userId: string) => void;
  onUserClicked: (username: string) => void;
}

export default function Suggestions({
  users,
  currentUser,
  onFollowToggle,
  onUserClicked,
}: SuggestionsProps) {
  // Exclude current user and filter down to a max of 4 users
  const activeSuggestions = users
    .filter((u) => u.id !== currentUser?.id)
    .slice(0, 4);

  if (activeSuggestions.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs">
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-gray-500" />
        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 font-display">
          People to Follow
        </h4>
      </div>

      <div className="space-y-3">
        {activeSuggestions.map((user) => {
          return (
            <div key={user.id} className="flex items-center justify-between gap-3 text-left">
              <button
                onClick={() => onUserClicked(user.username)}
                className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90 transition-opacity cursor-pointer focus:outline-none"
              >
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-xs text-gray-900 block truncate hover:underline leading-tight">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-gray-400 block truncate">
                    @{user.username}
                  </span>
                </div>
              </button>

              {currentUser && (
                <button
                  onClick={() => onFollowToggle(user.id)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                    user.isFollowing
                      ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      : "bg-black text-white hover:bg-gray-800"
                  }`}
                >
                  {user.isFollowing ? (
                    <span className="flex items-center gap-0.5">
                      <Check className="w-2.5 h-2.5" />
                      Following
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5">
                      <Plus className="w-2.5 h-2.5" />
                      Follow
                    </span>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
