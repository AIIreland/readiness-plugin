CREATE TABLE guest_transfers (
  key_hash TEXT NOT NULL,
  request_key TEXT NOT NULL,
  PRIMARY KEY(key_hash, request_key)
);
