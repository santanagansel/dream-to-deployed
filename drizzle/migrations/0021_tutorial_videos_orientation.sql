ALTER TABLE public.tutorial_videos
  ADD COLUMN IF NOT EXISTS orientation text NOT NULL DEFAULT 'horizontal'
  CHECK (orientation IN ('horizontal', 'vertical'));