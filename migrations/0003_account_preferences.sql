CREATE TABLE account_preferences (
  owner TEXT PRIMARY KEY NOT NULL,
  preferred_track TEXT NOT NULL CHECK (preferred_track IN ('ask', 'personal', 'company')),
  include_confidence INTEGER NOT NULL CHECK (include_confidence IN (0, 1))
);
