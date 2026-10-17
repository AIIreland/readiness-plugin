CREATE TABLE account_state (
  owner TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 0),
  pending INTEGER NOT NULL CHECK(pending IN (0, 1))
);
CREATE INDEX account_pending_deletion ON account_state(pending, owner);
