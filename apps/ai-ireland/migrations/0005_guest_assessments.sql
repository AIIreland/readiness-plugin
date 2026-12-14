CREATE TABLE guest_sessions (
  key_hash TEXT PRIMARY KEY,
  deleted INTEGER NOT NULL CHECK(deleted IN (0, 1))
);
CREATE TABLE guest_assessments (
  key_hash TEXT NOT NULL REFERENCES guest_sessions(key_hash),
  request_key TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(key_hash, request_key)
);
