"use client";

export default function PostCard({
  post,
  onToggleLike,
  isPending,
  currentUserId
}) {
  const mine = currentUserId && post.user_id === currentUserId;

  return (
    <article className="card postCard">
      <header className="postHeader">
        <strong>{post.username || "Unknown User"}</strong>
        {mine && <span className="pill">you</span>}
      </header>

      <p>{post.content}</p>

      {post.image_url ? (
        <img className="postImage" src={post.image_url} alt="post visual" />
      ) : null}

      <footer className="postFooter">
        <button
          type="button"
          onClick={() => onToggleLike(post)}
          disabled={isPending}
          className={post.viewer_has_liked ? "liked" : ""}
        >
          {post.viewer_has_liked ? "Unlike" : "Like"}
        </button>
        <span>{post.likes_count} likes</span>
      </footer>
    </article>
  );
}
