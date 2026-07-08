import React, { useState, useEffect } from "react";
import { User, Post } from "./types";
import AuthModal from "./components/AuthModal";
import CreatePostModal from "./components/CreatePostModal";
import EditProfileModal from "./components/EditProfileModal";
import PostCard from "./components/PostCard";
import Suggestions from "./components/Suggestions";
import {
  Home,
  Compass,
  PlusSquare,
  User as UserIcon,
  Users,
  LogOut,
  Sparkles,
  Search,
  MessageSquare,
  Activity,
  UserCheck,
  ChevronRight,
  Globe
} from "lucide-react";

export default function App() {
  // Navigation & Views
  const [currentView, setCurrentView] = useState<"home" | "explore" | "profile">("home");
  const [selectedProfileUsername, setSelectedProfileUsername] = useState<string | null>(null);

  // States
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileData, setProfileData] = useState<{ user: User; posts: Post[] } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [createPostModalOpen, setCreatePostModalOpen] = useState(false);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);

  // Loading/Error feedback
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  // Fetch Users & Posts
  const fetchAllData = async (userIdToSync?: string) => {
    try {
      const activeId = userIdToSync || currentUser?.id || "";
      
      // Fetch users list
      const usersRes = await fetch(`/api/users?currentUserId=${activeId}`);
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData);
        
        // Sync currentUser if updated in backend
        if (activeId) {
          const syncedUser = usersData.find((u: User) => u.id === activeId);
          if (syncedUser) {
            setCurrentUser(syncedUser);
            localStorage.setItem("mini_social_user", JSON.stringify(syncedUser));
          }
        }
      }

      // Fetch posts/feed
      const postsRes = await fetch(`/api/posts?currentUserId=${activeId}`);
      if (postsRes.ok) {
        const postsData = await postsRes.json();
        setPosts(postsData);
      }
    } catch (err) {
      console.error("Error fetching platform data:", err);
    } finally {
      setLoading(false);
    }
  };

  // On App Load: Restore user session or set first seed user
  useEffect(() => {
    const initializeApp = async () => {
      const savedUserRaw = localStorage.getItem("mini_social_user");
      let activeUserId = "";

      if (savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw);
          if (parsed && parsed.id) {
            setCurrentUser(parsed);
            activeUserId = parsed.id;
          }
        } catch {
          // Ignore parse errors
        }
      }

      // If no user found, fetch all users and set the first one as active default!
      try {
        const res = await fetch("/api/users");
        if (res.ok) {
          const usersList = await res.json();
          if (usersList.length > 0 && !activeUserId) {
            // Find "sophia_codes" as the perfect default interactive user
            const defaultUser = usersList.find((u: User) => u.username === "sophia_codes") || usersList[0];
            setCurrentUser(defaultUser);
            activeUserId = defaultUser.id;
            localStorage.setItem("mini_social_user", JSON.stringify(defaultUser));
          }
        }
      } catch (err) {
        console.error("Error setting default session:", err);
      }

      await fetchAllData(activeUserId);
    };

    initializeApp();
  }, []);

  // Fetch detailed profile when selected username changes
  useEffect(() => {
    const fetchProfile = async () => {
      if (!selectedProfileUsername) return;
      setProfileLoading(true);
      try {
        const activeId = currentUser?.id || "";
        const res = await fetch(`/api/users/${selectedProfileUsername}?currentUserId=${activeId}`);
        if (res.ok) {
          const data = await res.json();
          setProfileData(data);
        } else {
          console.error("Profile not found");
          setProfileData(null);
        }
      } catch (err) {
        console.error("Error loading profile:", err);
      } finally {
        setProfileLoading(false);
      }
    };

    if (currentView === "profile") {
      fetchProfile();
    }
  }, [selectedProfileUsername, currentView, currentUser?.id]);

  // Handle Select User
  const handleSelectUser = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("mini_social_user", JSON.stringify(user));
    fetchAllData(user.id);
  };

  // Handle Register Success
  const handleRegisterSuccess = (newUser: User) => {
    setCurrentUser(newUser);
    localStorage.setItem("mini_social_user", JSON.stringify(newUser));
    fetchAllData(newUser.id);
  };

  // Follow / Unfollow logic
  const handleFollowToggle = async (targetUserId: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await fetch(`/api/users/${targetUserId}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followerId: currentUser.id }),
      });

      if (!res.ok) throw new Error("Failed to follow/unfollow");
      
      // Update follow states in-place to ensure instant, buttery-smooth updates
      setUsers((prevUsers) =>
        prevUsers.map((u) => {
          if (u.id === targetUserId) {
            const isNowFollowing = !u.isFollowing;
            return {
              ...u,
              isFollowing: isNowFollowing,
              followersCount: isNowFollowing ? (u.followersCount || 0) + 1 : Math.max(0, (u.followersCount || 0) - 1),
            };
          }
          if (u.id === currentUser.id) {
            // Update following count of currentUser
            const isFollowingTarget = users.find((x) => x.id === targetUserId)?.isFollowing;
            return {
              ...u,
              followingCount: isFollowingTarget 
                ? Math.max(0, (u.followingCount || 0) - 1) 
                : (u.followingCount || 0) + 1,
            };
          }
          return u;
        })
      );

      // Sync active view profile if viewing that user
      if (profileData && profileData.user.id === targetUserId) {
        setProfileData((prev) => {
          if (!prev) return null;
          const isNowFollowing = !prev.user.isFollowing;
          return {
            ...prev,
            user: {
              ...prev.user,
              isFollowing: isNowFollowing,
              followersCount: isNowFollowing
                ? (prev.user.followersCount || 0) + 1
                : Math.max(0, (prev.user.followersCount || 0) - 1),
            },
          };
        });
      }

      // Sync local current user following count state
      setCurrentUser((prev) => {
        if (!prev) return null;
        const wasFollowing = users.find((x) => x.id === targetUserId)?.isFollowing;
        return {
          ...prev,
          followingCount: wasFollowing
            ? Math.max(0, (prev.followingCount || 0) - 1)
            : (prev.followingCount || 0) + 1,
        };
      });

      // Refetch background data to guarantee accurate server-side values
      fetchAllData();
    } catch (err) {
      console.error(err);
    }
  };

  // Post Card Updated Handler
  const handlePostUpdated = (updatedPost: Post) => {
    setPosts((prevPosts) => prevPosts.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
    
    // Also sync profile page posts if active
    if (profileData) {
      setProfileData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          posts: prev.posts.map((p) => (p.id === updatedPost.id ? updatedPost : p)),
        };
      });
    }
  };

  // Create Post success handler
  const handlePostCreated = (newPost: Post) => {
    setPosts((prev) => [newPost, ...prev]);
    // Redirect to home feed automatically
    setCurrentView("home");
    // Background sync
    fetchAllData();
  };

  // Edit profile success handler
  const handleProfileUpdated = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    localStorage.setItem("mini_social_user", JSON.stringify(updatedUser));
    
    // Sync lists
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u)));
    
    // If viewing own profile, update active profile view data
    if (profileData && profileData.user.id === updatedUser.id) {
      setProfileData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          user: { ...prev.user, ...updatedUser },
        };
      });
    }
    
    // Background sync
    fetchAllData();
  };

  // Navigation handlers
  const navigateToProfile = (username: string) => {
    setSelectedProfileUsername(username);
    setCurrentView("profile");
  };

  // Filter explore users
  const filteredUsers = users.filter((u) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return u.name.toLowerCase().includes(query) || u.username.toLowerCase().includes(query);
  });

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col antialiased selection:bg-black selection:text-white">
      
      {/* 1. Header (Desktop/Tablet Top Header & Mobile Brand Row) */}
      <header className="sticky top-0 bg-white border-b border-gray-100 z-30 shadow-xs/5 px-4 py-3 md:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo Brand */}
          <button
            onClick={() => {
              setCurrentView("home");
              setSelectedProfileUsername(null);
            }}
            className="flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="bg-black text-white p-2 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 animate-pulse" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-gray-900">
              Connect<span className="text-gray-400">.</span>
            </span>
          </button>

          {/* Quick Header Search Bar (Desktop Only) */}
          <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200/80 rounded-xl px-3 py-1.5 w-64 focus-within:ring-1 focus-within:ring-black focus-within:bg-white focus-within:border-black transition-all">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (currentView !== "explore") {
                  setCurrentView("explore");
                }
              }}
              className="bg-transparent border-none focus:outline-none text-xs w-full text-gray-700"
            />
          </div>

          {/* User Session Action Profile Widget */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2 bg-gray-50 p-1 pr-3 border border-gray-100 rounded-full shadow-2xs">
                <button
                  onClick={() => navigateToProfile(currentUser.username)}
                  className="block shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-8 h-8 rounded-full object-cover border border-white"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <div className="text-left leading-none hidden sm:block">
                  <span className="font-semibold text-xs text-gray-900 block truncate max-w-[100px]">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-gray-400">
                    @{currentUser.username}
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="bg-black text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-gray-800 transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}

            {/* Switch Account Action Icon Button */}
            <button
              onClick={() => setAuthModalOpen(true)}
              title="Switch profile/session"
              className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 hover:text-black transition-colors cursor-pointer"
            >
              <UserCheck className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Main Platform Layout Container */}
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col md:flex-row px-0 md:px-4 py-4 gap-6">
        
        {/* Left Side Navigation (Desktop Only) */}
        <aside className="hidden md:flex flex-col gap-1 w-56 shrink-0 text-left">
          <nav className="space-y-1">
            <button
              onClick={() => {
                setCurrentView("home");
                setSelectedProfileUsername(null);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                currentView === "home"
                  ? "bg-black text-white shadow-xs"
                  : "text-gray-600 hover:text-black hover:bg-gray-100"
              }`}
            >
              <Home className="w-4.5 h-4.5" />
              Home Feed
            </button>

            <button
              onClick={() => {
                setCurrentView("explore");
                setSelectedProfileUsername(null);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                currentView === "explore"
                  ? "bg-black text-white shadow-xs"
                  : "text-gray-600 hover:text-black hover:bg-gray-100"
              }`}
            >
              <Compass className="w-4.5 h-4.5" />
              Explore Users
            </button>

            <button
              onClick={() => {
                if (!currentUser) {
                  setAuthModalOpen(true);
                } else {
                  setCreatePostModalOpen(true);
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-600 hover:text-black hover:bg-gray-100 transition-all cursor-pointer"
            >
              <PlusSquare className="w-4.5 h-4.5" />
              Create Post
            </button>

            {currentUser && (
              <button
                onClick={() => navigateToProfile(currentUser.username)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentView === "profile" && selectedProfileUsername === currentUser.username
                    ? "bg-black text-white shadow-xs"
                    : "text-gray-600 hover:text-black hover:bg-gray-100"
                }`}
              >
                <UserIcon className="w-4.5 h-4.5" />
                My Profile
              </button>
            )}
          </nav>

          {/* Quick Active Profile State inside sidebar */}
          {currentUser && (
            <div className="mt-6 border border-gray-100 bg-white rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 block animate-ping"></span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                  Acting As
                </span>
              </div>
              <div className="flex items-center gap-3">
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-9 h-9 rounded-full object-cover border"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-xs text-gray-800 block truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-gray-400 block truncate">
                    @{currentUser.username}
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 bg-gray-50 p-2 rounded-lg leading-relaxed">
                Test following and commenting. You can switch users anytime via the top icon!
              </p>
            </div>
          )}
        </aside>

        {/* Center Contents Panel (Feed, Profile, or Explore) */}
        <main className="flex-1 min-w-0 px-4 md:px-0 max-w-xl mx-auto w-full">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-black border-t-transparent animate-spin"></div>
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider font-display">
                Connecting to platform...
              </p>
            </div>
          ) : (
            <>
              {/* VIEW: HOME FEED */}
              {currentView === "home" && (
                <div className="space-y-6">
                  {/* Quick Post Box Trigger */}
                  {currentUser && (
                    <div
                      onClick={() => setCreatePostModalOpen(true)}
                      className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-gray-200 transition-colors group"
                    >
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.name}
                        className="w-9 h-9 rounded-full object-cover border shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="bg-gray-50/80 rounded-xl px-4 py-2 text-left text-xs font-medium text-gray-400 flex-1 group-hover:bg-gray-100 transition-colors">
                        What's on your mind, {currentUser.name.split(" ")[0]}? Share an update...
                      </div>
                      <div className="bg-black/5 p-2 rounded-lg text-black group-hover:bg-black group-hover:text-white transition-all shrink-0">
                        <PlusSquare className="w-4.5 h-4.5" />
                      </div>
                    </div>
                  )}

                  {/* Header title */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <h2 className="text-base font-bold font-display text-gray-900 tracking-tight flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-500" />
                      Home Feed
                    </h2>
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                      {posts.length} Posts
                    </span>
                  </div>

                  {/* Posts List */}
                  {posts.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                      <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-gray-600">No posts in the system yet.</p>
                      <p className="text-xs text-gray-400 mt-1">Be the very first to publish a post and light up the feed!</p>
                      <button
                        onClick={() => {
                          if (!currentUser) setAuthModalOpen(true);
                          else setCreatePostModalOpen(true);
                        }}
                        className="mt-4 bg-black text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-gray-800 transition-colors cursor-pointer"
                      >
                        Publish First Post
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {posts.map((post) => (
                        <PostCard
                          key={post.id}
                          post={post}
                          currentUser={currentUser}
                          onPostUpdated={handlePostUpdated}
                          onUserClicked={navigateToProfile}
                          onAuthNeeded={() => setAuthModalOpen(true)}
                          usersList={users}
                          onFollowToggle={handleFollowToggle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW: EXPLORE USERS */}
              {currentView === "explore" && (
                <div className="space-y-6">
                  {/* Search Section */}
                  <div className="space-y-3">
                    <h2 className="text-base font-bold font-display text-gray-900 tracking-tight">
                      Explore Creators
                    </h2>
                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3.5 py-2 w-full shadow-2xs focus-within:ring-1 focus-within:ring-black focus-within:border-black transition-all">
                      <Search className="w-4.5 h-4.5 text-gray-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search by full name or @username..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-none focus:outline-none text-sm w-full text-gray-800"
                      />
                    </div>
                  </div>

                  {/* User Catalog Grid */}
                  {filteredUsers.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                      <Search className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-gray-600">No users match your search.</p>
                      <p className="text-xs text-gray-400 mt-1">Try searching for other terms or register a new account!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {filteredUsers.map((user) => {
                        const isSelf = currentUser?.id === user.id;
                        return (
                          <div
                            key={user.id}
                            className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs flex items-start justify-between gap-4 text-left hover:border-gray-200 transition-colors"
                          >
                            <button
                              onClick={() => navigateToProfile(user.username)}
                              className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer text-left focus:outline-none"
                            >
                              <img
                                src={user.avatarUrl}
                                alt={user.name}
                                className="w-12 h-12 rounded-full object-cover border"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-sm text-gray-900 block hover:underline leading-tight">
                                  {user.name}
                                </span>
                                <span className="text-xs text-gray-400 block mb-1">
                                  @{user.username}
                                </span>
                                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                                  {user.bio || "No bio description added."}
                                </p>
                                
                                {/* Follow stats quick bar */}
                                <div className="flex gap-3 text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-2 bg-gray-50/50 py-1 px-2 rounded-lg w-fit">
                                  <span>{user.followersCount || 0} Followers</span>
                                  <span>{user.followingCount || 0} Following</span>
                                </div>
                              </div>
                            </button>

                            {/* Follow Button */}
                            {currentUser && !isSelf && (
                              <button
                                onClick={() => handleFollowToggle(user.id)}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                                  user.isFollowing
                                    ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                    : "bg-black text-white hover:bg-gray-800"
                                }`}
                              >
                                {user.isFollowing ? "Following" : "Follow"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW: USER PROFILE */}
              {currentView === "profile" && (
                <div className="space-y-6">
                  {profileLoading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-black border-t-transparent animate-spin"></div>
                      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Loading Profile details...</p>
                    </div>
                  ) : profileData ? (
                    <div className="space-y-6 text-left">
                      
                      {/* Profile Card Header */}
                      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-2xs space-y-4">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
                          {/* Profile Picture */}
                          <img
                            src={profileData.user.avatarUrl}
                            alt={profileData.user.name}
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-gray-50 shrink-0 shadow-xs"
                            referrerPolicy="no-referrer"
                          />

                          {/* Profile Bio Details */}
                          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <h2 className="text-lg font-bold text-gray-900 font-display leading-tight">
                                  {profileData.user.name}
                                </h2>
                                <span className="text-xs text-gray-400 block mt-0.5">
                                  @{profileData.user.username}
                                </span>
                              </div>

                              {/* Action buttons */}
                              {currentUser && (
                                <div className="flex items-center justify-center sm:justify-start gap-2">
                                  {currentUser.id === profileData.user.id ? (
                                    <button
                                      onClick={() => setEditProfileModalOpen(true)}
                                      className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                      Edit Profile
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleFollowToggle(profileData.user.id)}
                                      className={`px-5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                        profileData.user.isFollowing
                                          ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                          : "bg-black text-white hover:bg-gray-800"
                                      }`}
                                    >
                                      {profileData.user.isFollowing ? "Following" : "Follow"}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Bio Description */}
                            <p className="text-xs text-gray-600 leading-relaxed max-w-md">
                              {profileData.user.bio || "No profile bio has been written yet."}
                            </p>

                            {/* Stat Counters Row */}
                            <div className="flex justify-center sm:justify-start items-center gap-6 pt-2">
                              <div className="text-left leading-tight">
                                <span className="font-bold text-sm text-gray-900 block tabular-nums">
                                  {profileData.posts.length}
                                </span>
                                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                                  Posts
                                </span>
                              </div>
                              <div className="text-left leading-tight">
                                <span className="font-bold text-sm text-gray-900 block tabular-nums">
                                  {profileData.user.followersCount || 0}
                                </span>
                                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                                  Followers
                                </span>
                              </div>
                              <div className="text-left leading-tight">
                                <span className="font-bold text-sm text-gray-900 block tabular-nums">
                                  {profileData.user.followingCount || 0}
                                </span>
                                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                                  Following
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* User's Posts list header */}
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <h3 className="text-sm font-bold font-display text-gray-800 tracking-tight">
                          Posts by {profileData.user.name.split(" ")[0]}
                        </h3>
                        <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                          {profileData.posts.length} Total
                        </span>
                      </div>

                      {/* User's Posts list content */}
                      {profileData.posts.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                          <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-sm font-semibold text-gray-600">No posts shared yet.</p>
                          <p className="text-xs text-gray-400 mt-1">This user has not published any updates to the platform.</p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {profileData.posts.map((post) => (
                            <PostCard
                              key={post.id}
                              post={{
                                ...post,
                                author: profileData.user // ensure up to date profile author metadata is bound
                              }}
                              currentUser={currentUser}
                              onPostUpdated={handlePostUpdated}
                              onUserClicked={navigateToProfile}
                              onAuthNeeded={() => setAuthModalOpen(true)}
                              usersList={users}
                              onFollowToggle={handleFollowToggle}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                      <UserIcon className="w-8 h-8 text-red-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-gray-600">User profile not found</p>
                      <button
                        onClick={() => setCurrentView("home")}
                        className="mt-4 bg-black text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-gray-800 transition-colors cursor-pointer"
                      >
                        Return to Home Feed
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>

        {/* Right Sidebar - Desktop Only (Active User details & Suggestions card) */}
        <aside className="hidden lg:flex flex-col gap-4 w-64 shrink-0 text-left">
          
          {/* Quick Active User Profile Card */}
          {currentUser && (
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-11 h-11 rounded-full object-cover border"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-sm text-gray-900 block truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-xs text-gray-400 block truncate">
                    @{currentUser.username}
                  </span>
                </div>
              </div>

              {/* Follower info row */}
              <div className="grid grid-cols-2 gap-2 text-center bg-gray-50/50 p-2 rounded-xl">
                <div>
                  <span className="font-bold text-xs text-gray-800 block leading-none tabular-nums">
                    {currentUser.followersCount || 0}
                  </span>
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider font-semibold">
                    Followers
                  </span>
                </div>
                <div>
                  <span className="font-bold text-xs text-gray-800 block leading-none tabular-nums">
                    {currentUser.followingCount || 0}
                  </span>
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider font-semibold">
                    Following
                  </span>
                </div>
              </div>

              <button
                onClick={() => navigateToProfile(currentUser.username)}
                className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-100 text-gray-700 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                Go to Profile
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Users suggestions widget */}
          <Suggestions
            users={users}
            currentUser={currentUser}
            onFollowToggle={handleFollowToggle}
            onUserClicked={navigateToProfile}
          />

          {/* Minimal Platform footer */}
          <div className="px-4 text-[10px] text-gray-400 leading-normal space-y-1">
            <p>© 2026 Connect Social Media Platform.</p>
            <p>Designed for responsive, mobile-first social communication in high-fidelity sandbox.</p>
          </div>
        </aside>
      </div>

      {/* 3. Mobile Navigation Bottom Bar */}
      <footer className="sticky bottom-0 bg-white border-t border-gray-100 py-2.5 px-4 md:hidden flex justify-around items-center z-30 shadow-lg">
        <button
          onClick={() => {
            setCurrentView("home");
            setSelectedProfileUsername(null);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            currentView === "home" ? "text-black" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Home</span>
        </button>

        <button
          onClick={() => {
            setCurrentView("explore");
            setSelectedProfileUsername(null);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            currentView === "explore" ? "text-black" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Explore</span>
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              setAuthModalOpen(true);
            } else {
              setCreatePostModalOpen(true);
            }
          }}
          className="flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600 cursor-pointer"
        >
          <PlusSquare className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Post</span>
        </button>

        {currentUser && (
          <button
            onClick={() => navigateToProfile(currentUser.username)}
            className={`flex flex-col items-center gap-1 cursor-pointer ${
              currentView === "profile" && selectedProfileUsername === currentUser.username
                ? "text-black"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Profile</span>
          </button>
        )}
      </footer>

      {/* 4. Overlay Modals */}
      
      {/* Switch User / Register Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        users={users}
        currentUser={currentUser}
        onSelectUser={handleSelectUser}
        onRegisterSuccess={handleRegisterSuccess}
      />

      {/* Create New Post Modal */}
      <CreatePostModal
        isOpen={createPostModalOpen}
        onClose={() => setCreatePostModalOpen(false)}
        currentUser={currentUser}
        onPostCreated={handlePostCreated}
      />

      {/* Edit Profile Modal */}
      {currentUser && (
        <EditProfileModal
          isOpen={editProfileModalOpen}
          onClose={() => setEditProfileModalOpen(false)}
          currentUser={currentUser}
          onProfileUpdated={handleProfileUpdated}
        />
      )}
    </div>
  );
}
