export interface User {
  id: string;
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
  followersCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  createdAt: string;
  user: User;
}

export interface Post {
  id: string;
  userId: string;
  text: string;
  imageUrl?: string;
  likes: string[];
  createdAt: string;
  author: User;
  hasLiked: boolean;
  likesCount: number;
  comments: Comment[];
}
