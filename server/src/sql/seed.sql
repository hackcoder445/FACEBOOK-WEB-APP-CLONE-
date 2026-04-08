INSERT INTO users (id, username, email, password_hash)
VALUES
  ('4d1c53a0-a0ee-4ec4-a31f-d368f723f8f0', 'ada', 'ada@example.com', '$2a$10$t6myu2uxx9GfXkISJ6bIxeE6B4EibJjMfZklTSa5fVx6fQyEjJ2mK'),
  ('f4b6be77-1171-4f01-bf34-d4ecad8a8c8a', 'grace', 'grace@example.com', '$2a$10$t6myu2uxx9GfXkISJ6bIxeE6B4EibJjMfZklTSa5fVx6fQyEjJ2mK')
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, user_id, content, image_url, likes_count)
VALUES
  ('f6f665d6-3247-4964-ba5c-5d00147ca174', '4d1c53a0-a0ee-4ec4-a31f-d368f723f8f0', 'Building a Facebook clone MVP with real-time likes today.', NULL, 0),
  ('a79bd25c-dfba-4dad-b83d-66e2d5e859e1', 'f4b6be77-1171-4f01-bf34-d4ecad8a8c8a', 'Optimistic UI makes apps feel fast and responsive.', NULL, 0)
ON CONFLICT (id) DO NOTHING;
