ALTER TABLE domain_providers
ADD COLUMN domain TEXT NOT NULL DEFAULT "DOMAIN TO BE ADDED";

ALTER TABLE domain_providers
ADD COLUMN tld TEXT NOT NULL DEFAULT "TLD TO BE ADDED";

CREATE TABLE domain_assignments (
    assignment_id               TEXT PRIMARY KEY,
    subdomain                   TEXT NOT NULL,
    assigned_region_id          TEXT,
    assigned_node_id            TEXT,
    assignment_type             TEXT NOT NULL,
    status                      TEXT NOT NULL,
    provider_registration_id    TEXT NOT NULL,
    FOREIGN KEY (provider_registration_id) REFERENCES domain_providers(registration_id)
);
