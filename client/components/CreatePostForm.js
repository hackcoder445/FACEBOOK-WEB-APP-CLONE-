"use client";

import { useState } from "react";

export default function CreatePostForm({ onSubmit, disabled }) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!content.trim()) {
      return;
    }
    await onSubmit({
      content: content.trim(),
      image_url: imageUrl.trim() || null
    });
    setContent("");
    setImageUrl("");
  }

  return (
    <section className="card">
      <h2>Create post</h2>
      <form onSubmit={submit} className="stack">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          placeholder="What's on your mind?"
          required
        />
        <input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Optional image URL"
        />
        <button type="submit" disabled={disabled}>
          {disabled ? "Posting..." : "Post"}
        </button>
      </form>
    </section>
  );
}
