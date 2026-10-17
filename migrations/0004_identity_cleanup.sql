-- Legacy jobs only revoked access; identity erasure is explicit for new requests.
ALTER TABLE account_state ADD COLUMN delete_identity INTEGER NOT NULL DEFAULT 0 CHECK (delete_identity IN (0, 1));
