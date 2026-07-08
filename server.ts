import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

// Define Types
interface User {
  id: string;
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
}

interface Post {
  id: string;
  userId: string;
  text: string;
  imageUrl?: string;
  likes: string[]; // list of userIds who liked
  createdAt: string;
}

interface Comment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  createdAt: string;
}

interface Follow {
  followerId: string;
  followingId: string;
}

interface DB {
  users: User[];
  posts: Post[];
  comments: Comment[];
  follows: Follow[];
}

// Initial Seed Data
const initialUsers: User[] = [
  {
    id: "user-1",
    username: "sophia_codes",
    name: "Sophia Chen",
    bio: "Software engineer 💻 Building the future with elegant code. Coffee enthusiast & design thinker. Let's create!",
    avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "user-2",
    username: "alex_adventures",
    name: "Alex Rivera",
    bio: "Photographer & explorer 🌲 Capturing the silent whispers of nature. Based in Pacific Northwest. Wanderlust active.",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "user-3",
    username: "marcus_eats",
    name: "Marcus Vance",
    bio: "Culinary artist & food reviewer 🍕 Finding the world's best street food, one bite at a time. Reviews are 100% honest.",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "user-4",
    username: "emma_design",
    name: "Emma Watson",
    bio: "Creative director & interior designer 🎨 Minimalist aesthetics, light, and natural textures. Simplicity is key.",
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const initialPosts: Post[] = [
  {
    id: "post-1",
    userId: "user-1",
    text: "Just deployed my new open-source library! 🚀 It's a lightweight, fully responsive layout system built on CSS Grid and subgrids. Clean code is a love letter to the future. Let me know what you think!",
    imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",
    likes: ["user-2", "user-3", "user-4"],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "post-2",
    userId: "user-2",
    text: "Woke up at 4:30 AM to catch the morning mist rolling over Diablo Lake. The cold air, the silence, and that soft blue light... completely worth the frozen fingers! 🏔️✨",
    imageUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&auto=format&fit=crop&q=80",
    likes: ["user-1", "user-4"],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "post-3",
    userId: "user-3",
    text: "Finally tried that hand-pulled noodle joint downtown. The chili oil had the perfect amount of Szechuan peppercorn numbness! Pure perfection. 🍜🔥",
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&auto=format&fit=crop&q=80",
    likes: ["user-1", "user-2"],
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "post-4",
    userId: "user-4",
    text: "Golden hour hitting the living room project. Natural oak, linen curtains, and a touch of terracotta. Designing spaces that feel like a deep breath in. ☀️🏡",
    imageUrl: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&auto=format&fit=crop&q=80",
    likes: ["user-2", "user-3"],
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
];

const initialComments: Comment[] = [
  {
    id: "comm-1",
    postId: "post-1",
    userId: "user-3",
    text: "Incredible work! Is there a package manager command to install it directly? Would love to test it in my food review catalog.",
    createdAt: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comm-2",
    postId: "post-1",
    userId: "user-1",
    text: "Thanks Marcus! Yes, you can install it using `npm i grid-compact-layout`.",
    createdAt: new Date(Date.now() - 1.7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comm-3",
    postId: "post-2",
    userId: "user-4",
    text: "This photo is absolutely stunning, Alex! The color grading is perfect and captures that tranquil mood so well.",
    createdAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comm-4",
    postId: "post-2",
    userId: "user-2",
    text: "Thank you Emma! The natural gradient was so clean that day, barely needed any touch-ups.",
    createdAt: new Date(Date.now() - 19 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comm-5",
    postId: "post-3",
    userId: "user-1",
    text: "OMG that chili oil looks lethal. Adding this to my dinner list tonight! 🌶️",
    createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
  },
];

const initialFollows: Follow[] = [
  { followerId: "user-2", followingId: "user-1" }, // Alex follows Sophia
  { followerId: "user-2", followingId: "user-4" }, // Alex follows Emma
  { followerId: "user-1", followingId: "user-2" }, // Sophia follows Alex
  { followerId: "user-1", followingId: "user-4" }, // Sophia follows Emma
  { followerId: "user-3", followingId: "user-1" }, // Marcus follows Sophia
  { followerId: "user-3", followingId: "user-2" }, // Marcus follows Alex
  { followerId: "user-4", followingId: "user-2" }, // Emma follows Alex
  { followerId: "user-4", followingId: "user-3" }, // Emma follows Marcus
];

// Helper to load/save Database
function getDB(): DB {
  if (!fs.existsSync(DB_FILE)) {
    const defaultDB: DB = {
      users: initialUsers,
      posts: initialPosts,
      comments: initialComments,
      follows: initialFollows,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf-8");
    return defaultDB;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading db file, resetting to seed data", err);
    const defaultDB: DB = {
      users: initialUsers,
      posts: initialPosts,
      comments: initialComments,
      follows: initialFollows,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf-8");
    return defaultDB;
  }
}

function saveDB(db: DB) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

// Middleware
app.use(express.json({ limit: "15mb" }));

// RESTful APIs

// Register
app.post("/api/auth/register", (req, res) => {
  const { username, name, bio, avatarUrl } = req.body;
  if (!username || !name) {
    return res.status(400).json({ error: "Username and Name are required" });
  }

  const db = getDB();
  const lowerUsername = username.trim().toLowerCase();

  // Check if username taken
  const exists = db.users.some((u) => u.username.toLowerCase() === lowerUsername);
  if (exists) {
    return res.status(400).json({ error: "Username already taken" });
  }

  const newUser: User = {
    id: `user-${Date.now()}`,
    username: lowerUsername.replace(/\s+/g, "_"),
    name: name.trim(),
    bio: bio ? bio.trim() : "",
    avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(username)}`,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDB(db);

  res.status(201).json(newUser);
});

// Login
app.post("/api/auth/login", (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const db = getDB();
  const lowerUsername = username.trim().toLowerCase();

  const user = db.users.find((u) => u.username.toLowerCase() === lowerUsername);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});

// Get Users List (with follow counts and follow details)
app.get("/api/users", (req, res) => {
  const db = getDB();
  const currentUserId = req.query.currentUserId as string;

  const usersWithMeta = db.users.map((user) => {
    const followers = db.follows.filter((f) => f.followingId === user.id).map((f) => f.followerId);
    const following = db.follows.filter((f) => f.followerId === user.id).map((f) => f.followingId);
    const isFollowing = currentUserId ? followers.includes(currentUserId) : false;

    return {
      ...user,
      followersCount: followers.length,
      followingCount: following.length,
      isFollowing,
    };
  });

  res.json(usersWithMeta);
});

// Get Profile details of a specific user by username
app.get("/api/users/:username", (req, res) => {
  const db = getDB();
  const username = req.params.username.trim().toLowerCase();
  const currentUserId = req.query.currentUserId as string;

  const user = db.users.find((u) => u.username.toLowerCase() === username);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const followers = db.follows.filter((f) => f.followingId === user.id).map((f) => f.followerId);
  const following = db.follows.filter((f) => f.followerId === user.id).map((f) => f.followingId);
  const isFollowing = currentUserId ? followers.includes(currentUserId) : false;

  const userPosts = db.posts
    .filter((p) => p.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json({
    user: {
      ...user,
      followersCount: followers.length,
      followingCount: following.length,
      isFollowing,
    },
    posts: userPosts,
  });
});

// Update profile bio/details
app.put("/api/users/:userId", (req, res) => {
  const db = getDB();
  const userId = req.params.userId;
  const { name, bio, avatarUrl } = req.body;

  const userIdx = db.users.findIndex((u) => u.id === userId);
  if (userIdx === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  if (name) db.users[userIdx].name = name.trim();
  if (bio !== undefined) db.users[userIdx].bio = bio.trim();
  if (avatarUrl) db.users[userIdx].avatarUrl = avatarUrl;

  saveDB(db);
  res.json(db.users[userIdx]);
});

// Follow / Unfollow toggle
app.post("/api/users/:userId/follow", (req, res) => {
  const { followerId } = req.body;
  const followingId = req.params.userId;

  if (!followerId) {
    return res.status(400).json({ error: "followerId is required" });
  }
  if (followerId === followingId) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  const db = getDB();
  const followerExists = db.users.some((u) => u.id === followerId);
  const followingExists = db.users.some((u) => u.id === followingId);

  if (!followerExists || !followingExists) {
    return res.status(404).json({ error: "Follower or Following user not found" });
  }

  const existingIdx = db.follows.findIndex(
    (f) => f.followerId === followerId && f.followingId === followingId
  );

  let isFollowing = false;
  if (existingIdx > -1) {
    // Unfollow
    db.follows.splice(existingIdx, 1);
  } else {
    // Follow
    db.follows.push({ followerId, followingId });
    isFollowing = true;
  }

  saveDB(db);

  const followersCount = db.follows.filter((f) => f.followingId === followingId).length;
  res.json({ isFollowing, followersCount });
});

// Get Feed Posts
app.get("/api/posts", (req, res) => {
  const db = getDB();
  const currentUserId = req.query.currentUserId as string;

  // Enhance posts with Author info, Likes status, Comments (and comment authors)
  const enhancedPosts = db.posts.map((post) => {
    const author = db.users.find((u) => u.id === post.userId);
    const hasLiked = currentUserId ? post.likes.includes(currentUserId) : false;

    const postComments = db.comments
      .filter((c) => c.postId === post.id)
      .map((comm) => {
        const commAuthor = db.users.find((u) => u.id === comm.userId);
        return {
          ...comm,
          user: commAuthor || {
            id: comm.userId,
            username: "deleted_user",
            name: "Deleted User",
            avatarUrl: "https://api.dicebear.com/7.x/initials/svg?seed=DU",
            bio: "",
            createdAt: "",
          },
        };
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    return {
      ...post,
      author: author || {
        id: post.userId,
        username: "deleted_user",
        name: "Deleted User",
        avatarUrl: "https://api.dicebear.com/7.x/initials/svg?seed=DU",
        bio: "",
        createdAt: "",
      },
      hasLiked,
      likesCount: post.likes.length,
      comments: postComments,
    };
  });

  // Sort feed from newest to oldest
  enhancedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(enhancedPosts);
});

// Create Post
app.post("/api/posts", (req, res) => {
  const { userId, text, imageUrl } = req.body;
  if (!userId || !text) {
    return res.status(400).json({ error: "userId and text are required" });
  }

  const db = getDB();
  const userExists = db.users.some((u) => u.id === userId);
  if (!userExists) {
    return res.status(404).json({ error: "User not found" });
  }

  const newPost: Post = {
    id: `post-${Date.now()}`,
    userId,
    text: text.trim(),
    imageUrl: imageUrl ? imageUrl.trim() : undefined,
    likes: [],
    createdAt: new Date().toISOString(),
  };

  db.posts.push(newPost);
  saveDB(db);

  // Return enhanced created post
  const author = db.users.find((u) => u.id === userId);
  const enhancedPost = {
    ...newPost,
    author: author!,
    hasLiked: false,
    likesCount: 0,
    comments: [],
  };

  res.status(201).json(enhancedPost);
});

// Like / Unlike Toggle
app.post("/api/posts/:postId/like", (req, res) => {
  const { userId } = req.body;
  const postId = req.params.postId;

  if (!userId) {
    return res.status(400).json({ error: "userId is required to like" });
  }

  const db = getDB();
  const postIdx = db.posts.findIndex((p) => p.id === postId);
  if (postIdx === -1) {
    return res.status(404).json({ error: "Post not found" });
  }

  const likes = db.posts[postIdx].likes;
  const userLikeIdx = likes.indexOf(userId);

  let hasLiked = false;
  if (userLikeIdx > -1) {
    // Unlike
    likes.splice(userLikeIdx, 1);
  } else {
    // Like
    likes.push(userId);
    hasLiked = true;
  }

  saveDB(db);

  res.json({
    likesCount: likes.length,
    hasLiked,
    likes,
  });
});

// Comment on Post
app.post("/api/posts/:postId/comments", (req, res) => {
  const { userId, text } = req.body;
  const postId = req.params.postId;

  if (!userId || !text) {
    return res.status(400).json({ error: "userId and text are required" });
  }

  const db = getDB();
  const postExists = db.posts.some((p) => p.id === postId);
  const user = db.users.find((u) => u.id === userId);

  if (!postExists || !user) {
    return res.status(444).json({ error: "Post or User not found" });
  }

  const newComment: Comment = {
    id: `comm-${Date.now()}`,
    postId,
    userId,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };

  db.comments.push(newComment);
  saveDB(db);

  const enhancedComment = {
    ...newComment,
    user,
  };

  res.status(201).json(enhancedComment);
});

// Vite & Static Asset Handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // For Express v4, wildcard is '*'
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express] Full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
