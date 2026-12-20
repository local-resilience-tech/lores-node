use sqlx::{Executor, Sqlite, SqlitePool};

#[derive(sqlx::FromRow)]
pub struct DomainAssignmentRow {
    pub assignment_id: String,
    pub subdomain: String,
    pub assigned_region_id: Option<String>,
    pub assigned_node_id: Option<String>,
    pub assignment_type: String,
    pub status: String,
    pub provider_registration_id: String,
}

#[derive(sqlx::FromRow)]
pub struct ProviderWithNodeRow {
    pub provider_registration_id: String,
    pub assigned_node_id: String,
}

pub struct DomainAssignmentsRepo {}

impl DomainAssignmentsRepo {
    pub fn init() -> Self {
        DomainAssignmentsRepo {}
    }

    // upsert
    pub async fn upsert<'e, 'c: 'e, E>(&self, pool: E, assignment: DomainAssignmentRow) -> Result<(), sqlx::Error>
    where
        E: Executor<'c, Database = sqlx::Sqlite>,
    {
        sqlx::query::<Sqlite>(
            "
            INSERT INTO domain_assignments (assignment_id, subdomain, assigned_region_id, assigned_node_id, assignment_type, status, provider_registration_id)
            VALUES(?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(assignment_id)
            DO UPDATE SET subdomain = excluded.subdomain AND assigned_region_id = excluded.assigned_region_id AND assigned_node_id = excluded.assigned_node_id
            AND status = excluded.status
            ",
        )
        .bind(&assignment.assignment_id)
        .bind(&assignment.subdomain)
        .bind(&assignment.assigned_region_id)
        .bind(&assignment.assigned_node_id)
        .bind(&assignment.assignment_type)
        .bind(&assignment.status)
        .bind(&assignment.provider_registration_id)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn all(&self, pool: &SqlitePool) -> Result<Vec<DomainAssignmentRow>, sqlx::Error> {
        let rows = sqlx::query_as::<Sqlite, DomainAssignmentRow>(
            "
            SELECT assignment_id, subdomain, assigned_region_id, assigned_node_id, assignment_type, status, provider_registration_id
            FROM domain_assignments
            ",
        )
        .fetch_all(pool)
        .await?;

        Ok(rows)
    }

    pub async fn delete<'e, 'c: 'e, E>(&self, pool: E, assignment_id: &str) -> Result<bool, sqlx::Error>
    where
        E: Executor<'c, Database = sqlx::Sqlite>,
    {
        let rows_affected = sqlx::query("DELETE FROM domain_assignments WHERE assignment_id = ?")
            .bind(assignment_id)
            .execute(pool)
            .await?
            .rows_affected();

        Ok(rows_affected > 0)
    }
    // add a test
    pub async fn validate_no_existing_registrations_for_nodes<'e, 'c: 'e, E>(
        &self,
        pool: E,
        domain_provider_registration: &str,
        node_ids: &Vec<String>,
    ) -> Result<Vec<ProviderWithNodeRow>, sqlx::Error>
    where
        E: Executor<'c, Database = sqlx::Sqlite>,
    {
        let rows = sqlx::query_as::<Sqlite, ProviderWithNodeRow>(
            "
            SELECT provider_registration_id, assigned_node_id
            FROM domain_assignments
            WHERE provider_registration_id != ? AND assigned_node_id IN (?)
            ",
        )
        .bind(domain_provider_registration)
        .bind(node_ids.join(", "))
        .fetch_all(pool)
        .await?;

        Ok(rows)
    }
}
