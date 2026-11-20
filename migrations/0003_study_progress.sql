ALTER TABLE users
  ADD COLUMN study_time_zone TEXT;

CREATE TABLE IF NOT EXISTS focus_sessions (
  user_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  focus_duration_seconds INTEGER NOT NULL CHECK (focus_duration_seconds = 1500),
  completion_status TEXT NOT NULL CHECK (completion_status = 'completed'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, session_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_completed_at
  ON focus_sessions (user_id, completed_at);
