CREATE TABLE assessments (
  owner TEXT NOT NULL,
  request_key TEXT NOT NULL,
  id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  assessment TEXT NOT NULL CHECK(json_valid(assessment)),
  result TEXT NOT NULL CHECK(json_valid(result)),
  PRIMARY KEY (owner, id),
  UNIQUE (owner, request_key)
);
CREATE INDEX assessments_owner_created ON assessments(owner, created_at DESC);
