-- Export your PostgreSQL schema as SQLens JSON — no tools needed beyond psql.
--
--   psql "postgresql://user:pass@host:5432/mydb" -t -A -f introspect_postgres.sql > schema.json
--
-- Reads ONLY catalog metadata (structure); never touches your data.
-- Paste the resulting schema.json into SQLens -> Schema -> Upload.

SELECT json_build_object('tables', json_agg(t)) FROM (
  SELECT
    c.relname AS name,
    'public'  AS schema_name,
    GREATEST(c.reltuples::bigint, 0) AS row_count_estimate,
    (
      SELECT json_agg(json_build_object(
        'name', a.attname,
        'data_type', format_type(a.atttypid, a.atttypmod),
        'is_nullable', NOT a.attnotnull,
        'is_primary_key', COALESCE((
          SELECT TRUE FROM pg_index i
          WHERE i.indrelid = c.oid AND i.indisprimary AND a.attnum = ANY(i.indkey)
        ), FALSE),
        'is_foreign_key', fk.ref IS NOT NULL,
        'references', fk.ref
      ) ORDER BY a.attnum)
      FROM pg_attribute a
      LEFT JOIN LATERAL (
        SELECT (SELECT relname FROM pg_class WHERE oid = con.confrelid) || '.' ||
               (SELECT attname FROM pg_attribute
                WHERE attrelid = con.confrelid
                  AND attnum = con.confkey[array_position(con.conkey, a.attnum)]) AS ref
        FROM pg_constraint con
        WHERE con.conrelid = c.oid AND con.contype = 'f' AND a.attnum = ANY(con.conkey)
        LIMIT 1
      ) fk ON TRUE
      WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    ) AS columns,
    (
      SELECT COALESCE(json_agg(json_build_object(
        'name', ic.relname,
        'is_unique', i.indisunique,
        'columns', (
          SELECT json_agg(att.attname ORDER BY k.ord)
          FROM unnest(i.indkey) WITH ORDINALITY AS k(attnum, ord)
          JOIN pg_attribute att ON att.attrelid = c.oid AND att.attnum = k.attnum
        )
      )), '[]'::json)
      FROM pg_index i
      JOIN pg_class ic ON ic.oid = i.indexrelid
      WHERE i.indrelid = c.oid
    ) AS indexes
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relkind = 'r' AND n.nspname = 'public'
) t;
