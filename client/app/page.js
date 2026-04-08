"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import AuthPanel from "../components/AuthPanel";
import CreatePostForm from "../components/CreatePostForm";
import PostCard from "../components/PostCard";
import {
  createPost,
  fetchPosts,
  getApiBaseUrl,
  likePost,
  unlikePost
} from "../lib/api";

const STORAGE_KEY = "fb-clone-auth";
const LIKE_DEBOUNCE_MS = 350;

function upsertPostAtTop(current, incoming) {
  const existingIndex = current.findIndex((post) => post.id === incoming.id);
  if (existingIndex === -1) {
    return [incoming, ...current];
  }
  const next = [...current];
  next[existingIndex] = { ...next[existingIndex], ...incoming };
  return next;
}

export default function HomePage() {
  const [auth, setAuth] = useState(null);
  const [posts, setPosts] = useState([]);
  const [feedError, setFeedError] = useState("");
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [posting, setPosting] = useState(false);
  const [pendingLikes, setPendingLikes] = useState({});
  const debounceTimers = useRef({});

  const token = auth?.token || null;
  const currentUserId = auth?.user?.id || null;

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setAuth(JSON.parse(stored));
      } catch (_error) {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  useEffect(() => {
    if (!auth) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  }, [auth]);

  useEffect(() => {
    async function loadFeed() {
      setLoadingPosts(true);
      setFeedError("");
      try {
        const data = await fetchPosts(token);
        setPosts(data);
      } catch (error) {
        setFeedError(error.message);
      } finally {
        setLoadingPosts(false);
      }
    }
    loadFeed();
  }, [token]);

  useEffect(() => {
    const socket = io(getApiBaseUrl(), {
      transports: ["websocket"]
    });

    socket.on("post_liked", (event) => {
      setPosts((current) =>
        current.map((post) =>
          post.id === event.post_id
            ? { ...post, likes_count: event.new_likes_count }
            : post
        )
      );
    });

    socket.on("post_created", (event) => {
      setPosts((current) => upsertPostAtTop(current, event));
    });

    socket.on("post_unliked", (event) => {
      setPosts((current) =>
        current.map((post) =>
          post.id === event.post_id
            ? { ...post, likes_count: event.new_likes_count }
            : post
        )
      );
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  async function handleCreatePost(payload) {
    if (!token) {
      setFeedError("Please login first.");
      return;
    }

    setPosting(true);
    setFeedError("");
    try {
      const newPost = await createPost(payload, token);
      setPosts((current) => upsertPostAtTop(current, newPost));
    } catch (error) {
      setFeedError(error.message);
    } finally {
      setPosting(false);
    }
  }

  function scheduleLikeRequest(post, shouldLike, snapshot) {
    const request = shouldLike ? likePost : unlikePost;
    request(post.id, token)
      .then((response) => {
        setPosts((current) =>
          current.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  likes_count: response.likes_count,
                  viewer_has_liked: response.liked
                }
              : item
          )
        );
      })
      .catch((error) => {
        setPosts((current) =>
          current.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  likes_count: snapshot.likes_count,
                  viewer_has_liked: snapshot.viewer_has_liked
                }
              : item
          )
        );
        setFeedError(error.message);
      })
      .finally(() => {
        setPendingLikes((prev) => {
          const next = { ...prev };
          delete next[post.id];
          return next;
        });
      });
  }

  function handleToggleLike(post) {
    if (!token) {
      setFeedError("Please login to like posts.");
      return;
    }

    if (debounceTimers.current[post.id]) {
      return;
    }

    const shouldLike = !post.viewer_has_liked;
    const snapshot = {
      likes_count: post.likes_count,
      viewer_has_liked: post.viewer_has_liked
    };

    setPendingLikes((prev) => ({ ...prev, [post.id]: true }));
    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? {
              ...item,
              viewer_has_liked: shouldLike,
              likes_count: Math.max(item.likes_count + (shouldLike ? 1 : -1), 0)
            }
          : item
      )
    );

    debounceTimers.current[post.id] = window.setTimeout(() => {
      scheduleLikeRequest(post, shouldLike, snapshot);
      delete debounceTimers.current[post.id];
    }, LIKE_DEBOUNCE_MS);
  }

  function handleAuth(response) {
    setAuth(response);
    setFeedError("");
  }

  function logout() {
    setAuth(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }

  const sortedPosts = useMemo(() => posts, [posts]);

  return (
    <main className="page">
      <div className="hero">
        <h1>Facebook Clone MVP</h1>
        <p>Posts, feed, auth, and dynamic real-time likes.</p>
      </div>

      <div className="grid">
        <aside className="panel">
          {!auth ? (
            <AuthPanel onAuth={handleAuth} />
          ) : (
            <section className="card stack">
              <h2>Welcome, {auth.user.username}</h2>
              <p className="muted">{auth.user.email}</p>
              <button onClick={logout}>Logout</button>
            </section>
          )}
          <CreatePostForm onSubmit={handleCreatePost} disabled={!auth || posting} />
        </aside>

        <section className="feed">
          <h2>Feed</h2>
          {feedError ? <p className="error">{feedError}</p> : null}
          {loadingPosts ? <p className="muted">Loading posts...</p> : null}
          {!loadingPosts && sortedPosts.length === 0 ? (
            <p className="muted">No posts yet. Be the first to post.</p>
          ) : null}
          <div className="stack">
            {sortedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onToggleLike={handleToggleLike}
                isPending={Boolean(pendingLikes[post.id])}
                currentUserId={currentUserId}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
