import { v4 as uuidv4 } from "uuid";

const memory = {
  users: new Map(),
  posts: new Map(),
  likes: new Set()
};

function likeKey(userId, postId) {
  return `${userId}:${postId}`;
}

export function resetMemoryStore() {
  memory.users.clear();
  memory.posts.clear();
  memory.likes.clear();
}

export function createUser({ username, email, passwordHash }) {
  const id = uuidv4();
  const now = new Date().toISOString();
  const user = {
    id,
    username,
    email,
    password_hash: passwordHash,
    created_at: now,
    updated_at: now
  };
  memory.users.set(id, user);
  return user;
}

export function findUserByEmail(email) {
  for (const user of memory.users.values()) {
    if (user.email === email) {
      return user;
    }
  }
  return null;
}

export function findUserByUsernameOrEmail(username, email) {
  for (const user of memory.users.values()) {
    if (user.username === username || user.email === email) {
      return user;
    }
  }
  return null;
}

export function getUserById(id) {
  return memory.users.get(id) || null;
}

export function createPost({ userId, username, content, imageUrl }) {
  const id = uuidv4();
  const now = new Date().toISOString();
  const post = {
    id,
    user_id: userId,
    username,
    content,
    image_url: imageUrl,
    likes_count: 0,
    created_at: now,
    updated_at: now
  };
  memory.posts.set(id, post);
  return post;
}

export function listPosts(viewerId) {
  const posts = Array.from(memory.posts.values())
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((post) => ({
      ...post,
      viewer_has_liked: viewerId
        ? memory.likes.has(likeKey(viewerId, post.id))
        : false
    }));
  return posts;
}

export function getPostById(id, viewerId) {
  const post = memory.posts.get(id);
  if (!post) {
    return null;
  }
  return {
    ...post,
    viewer_has_liked: viewerId
      ? memory.likes.has(likeKey(viewerId, post.id))
      : false
  };
}

export function deletePost(id, userId) {
  const post = memory.posts.get(id);
  if (!post || post.user_id !== userId) {
    return false;
  }
  memory.posts.delete(id);
  for (const key of memory.likes) {
    if (key.endsWith(`:${id}`)) {
      memory.likes.delete(key);
    }
  }
  return true;
}

export function likePost({ postId, userId }) {
  const post = memory.posts.get(postId);
  if (!post) {
    return { exists: false };
  }
  const key = likeKey(userId, postId);
  if (memory.likes.has(key)) {
    return { exists: true, already: true, likes_count: post.likes_count };
  }
  memory.likes.add(key);
  post.likes_count += 1;
  post.updated_at = new Date().toISOString();
  return { exists: true, already: false, likes_count: post.likes_count };
}

export function unlikePost({ postId, userId }) {
  const post = memory.posts.get(postId);
  if (!post) {
    return { exists: false };
  }
  const key = likeKey(userId, postId);
  if (!memory.likes.has(key)) {
    return { exists: true, already: true, likes_count: post.likes_count };
  }
  memory.likes.delete(key);
  post.likes_count = Math.max(post.likes_count - 1, 0);
  post.updated_at = new Date().toISOString();
  return { exists: true, already: false, likes_count: post.likes_count };
}
