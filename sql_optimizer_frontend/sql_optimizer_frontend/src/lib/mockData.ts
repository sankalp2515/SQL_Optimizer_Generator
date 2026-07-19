import type {
  SchemaMetadata,
  OptimizationResult,
  AnalyticsResult,
  HistoryEntry,
} from './types';

export const MOCK_SCHEMA: SchemaMetadata = {
  id: 'schema-001',
  schemaId: 'schema-001',
  createdAt: '2026-04-28T09:14:22Z',
  name: 'ecommerce_prod',
  dialect: 'postgresql',
  uploadedAt: '2026-04-28T09:14:22Z',
  validationStatus: 'valid',
  tables: [
    {
      name: 'orders',
      tableName: 'orders',
      schema: 'public',
      rowCount: 2847391,
      description: 'Customer purchase orders',
      columns: [
        { name: 'order_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: true, isForeignKey: false, isIndexed: true, cardinality: 2847391 },
        { name: 'customer_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'customers', referencesColumn: 'customer_id', cardinality: 184221 },
        { name: 'product_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'products', referencesColumn: 'product_id', cardinality: 94103 },
        { name: 'status', dataType: 'varchar(32)', type: 'varchar(32)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 6 },
        { name: 'total_amount', dataType: 'numeric(12,2)', type: 'numeric(12,2)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 1203847 },
        { name: 'discount_pct', dataType: 'numeric(5,2)', type: 'numeric(5,2)', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 201 },
        { name: 'created_at', dataType: 'timestamptz', type: 'timestamptz', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 2847391 },
        { name: 'updated_at', dataType: 'timestamptz', type: 'timestamptz', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 2847391 },
        { name: 'region_code', dataType: 'char(2)', type: 'char(2)', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 48 },
        { name: 'fulfillment_center', dataType: 'varchar(64)', type: 'varchar(64)', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 12 },
      ],
      indexes: [
        { name: 'orders_pkey', indexName: 'orders_pkey', columns: ['order_id'], isUnique: true, indexType: 'btree' },
        { name: 'orders_customer_id_idx', indexName: 'orders_customer_id_idx', columns: ['customer_id'], isUnique: false, indexType: 'btree' },
        { name: 'orders_created_at_idx', indexName: 'orders_created_at_idx', columns: ['created_at'], isUnique: false, indexType: 'btree' },
        { name: 'orders_status_idx', indexName: 'orders_status_idx', columns: ['status'], isUnique: false, indexType: 'btree' },
      ],
    },
    {
      name: 'customers',
      tableName: 'customers',
      schema: 'public',
      rowCount: 184221,
      description: 'Registered customer accounts',
      columns: [
        { name: 'customer_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: true, isForeignKey: false, isIndexed: true, cardinality: 184221 },
        { name: 'email', dataType: 'varchar(255)', type: 'varchar(255)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 184221 },
        { name: 'full_name', dataType: 'varchar(255)', type: 'varchar(255)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 183901 },
        { name: 'tier', dataType: 'varchar(16)', type: 'varchar(16)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 4 },
        { name: 'country_code', dataType: 'char(2)', type: 'char(2)', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 89 },
        { name: 'created_at', dataType: 'timestamptz', type: 'timestamptz', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 184221 },
        { name: 'last_login_at', dataType: 'timestamptz', type: 'timestamptz', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 184000 },
        { name: 'is_active', dataType: 'boolean', type: 'boolean', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 2 },
      ],
      indexes: [
        { name: 'customers_pkey', indexName: 'customers_pkey', columns: ['customer_id'], isUnique: true, indexType: 'btree' },
        { name: 'customers_email_idx', indexName: 'customers_email_idx', columns: ['email'], isUnique: true, indexType: 'btree' },
        { name: 'customers_tier_is_active_idx', indexName: 'customers_tier_is_active_idx', columns: ['tier', 'is_active'], isUnique: false, indexType: 'btree' },
      ],
    },
    {
      name: 'products',
      tableName: 'products',
      schema: 'public',
      rowCount: 94103,
      description: 'Product catalog',
      columns: [
        { name: 'product_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: true, isForeignKey: false, isIndexed: true, cardinality: 94103 },
        { name: 'sku', dataType: 'varchar(64)', type: 'varchar(64)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 94103 },
        { name: 'name', dataType: 'varchar(255)', type: 'varchar(255)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 93891 },
        { name: 'category_id', dataType: 'integer', type: 'integer', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'categories', referencesColumn: 'category_id', cardinality: 312 },
        { name: 'price', dataType: 'numeric(10,2)', type: 'numeric(10,2)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 48291 },
        { name: 'stock_qty', dataType: 'integer', type: 'integer', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 9841 },
        { name: 'is_active', dataType: 'boolean', type: 'boolean', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 2 },
        { name: 'created_at', dataType: 'timestamptz', type: 'timestamptz', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 94103 },
      ],
      indexes: [
        { name: 'products_pkey', indexName: 'products_pkey', columns: ['product_id'], isUnique: true, indexType: 'btree' },
        { name: 'products_sku_idx', indexName: 'products_sku_idx', columns: ['sku'], isUnique: true, indexType: 'btree' },
        { name: 'products_category_is_active_idx', indexName: 'products_category_is_active_idx', columns: ['category_id', 'is_active'], isUnique: false, indexType: 'btree' },
      ],
    },
    {
      name: 'order_items',
      tableName: 'order_items',
      schema: 'public',
      rowCount: 9124882,
      description: 'Line items within each order',
      columns: [
        { name: 'item_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: true, isForeignKey: false, isIndexed: true, cardinality: 9124882 },
        { name: 'order_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'orders', referencesColumn: 'order_id', cardinality: 2847391 },
        { name: 'product_id', dataType: 'bigint', type: 'bigint', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'products', referencesColumn: 'product_id', cardinality: 94103 },
        { name: 'quantity', dataType: 'integer', type: 'integer', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 48 },
        { name: 'unit_price', dataType: 'numeric(10,2)', type: 'numeric(10,2)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 48291 },
        { name: 'line_total', dataType: 'numeric(12,2)', type: 'numeric(12,2)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 8921043 },
      ],
      indexes: [
        { name: 'order_items_pkey', indexName: 'order_items_pkey', columns: ['item_id'], isUnique: true, indexType: 'btree' },
        { name: 'order_items_order_id_idx', indexName: 'order_items_order_id_idx', columns: ['order_id'], isUnique: false, indexType: 'btree' },
        { name: 'order_items_product_id_idx', indexName: 'order_items_product_id_idx', columns: ['product_id'], isUnique: false, indexType: 'btree' },
      ],
    },
    {
      name: 'categories',
      tableName: 'categories',
      schema: 'public',
      rowCount: 312,
      description: 'Product category hierarchy',
      columns: [
        { name: 'category_id', dataType: 'integer', type: 'integer', isNullable: false, nullable: false, isPrimaryKey: true, isForeignKey: false, isIndexed: true, cardinality: 312 },
        { name: 'name', dataType: 'varchar(128)', type: 'varchar(128)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: false, cardinality: 312 },
        { name: 'parent_id', dataType: 'integer', type: 'integer', isNullable: true, nullable: true, isPrimaryKey: false, isForeignKey: true, isIndexed: true, referencesTable: 'categories', referencesColumn: 'category_id', cardinality: 48 },
        { name: 'slug', dataType: 'varchar(128)', type: 'varchar(128)', isNullable: false, nullable: false, isPrimaryKey: false, isForeignKey: false, isIndexed: true, cardinality: 312 },
      ],
      indexes: [
        { name: 'categories_pkey', indexName: 'categories_pkey', columns: ['category_id'], isUnique: true, indexType: 'btree' },
        { name: 'categories_slug_idx', indexName: 'categories_slug_idx', columns: ['slug'], isUnique: true, indexType: 'btree' },
      ],
    },
  ],
};

export const MOCK_OPTIMIZATION_RESULT: OptimizationResult = {
  schemaId: 'sample-schema-001',
  status: 'completed',
  planSource: 'estimated',
  sessionId: 'session-opt-2847',
  traceId: 'trc-7f3a9b2c',
  originalSql: `SELECT c.full_name, c.email, COUNT(o.order_id) AS order_count,
  SUM(o.total_amount) AS lifetime_value
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.is_active = true
  AND o.created_at >= '2026-01-01' AND o.status NOT IN ('cancelled', 'refunded')
GROUP BY c.customer_id, c.full_name, c.email
ORDER BY lifetime_value DESC
LIMIT 100;`,
  optimizedSql: `SELECT
  c.full_name,
  c.email,
  agg.order_count,
  agg.lifetime_value
FROM customers c
INNER JOIN (
  SELECT
    customer_id,
    COUNT(order_id)        AS order_count,
    SUM(total_amount)      AS lifetime_value
  FROM orders
  WHERE created_at >= '2026-01-01'
    AND status = ANY(ARRAY['completed','shipped','processing'])
  GROUP BY customer_id
) agg ON agg.customer_id = c.customer_id
WHERE c.is_active = true
ORDER BY agg.lifetime_value DESC
LIMIT 100;`,
  dialect: 'postgresql',
  confidenceScore: 91,
  planBefore: {
    planId: 'plan-before-001',
    totalCost: 48291.4,
    estimatedRows: 184221,
    planningTime: 3.2,
    executionTime: 2841.7,
    planNodes: [
      { nodeType: 'Limit', cost: 48291.4, rows: 100, width: 48 },
      { nodeType: 'Sort', cost: 48241.2, rows: 184221, width: 48 },
      { nodeType: 'Hash Left Join', cost: 12831.0, rows: 184221, width: 48 },
      { nodeType: 'Seq Scan (customers)', cost: 3241.0, rows: 184221, width: 32 },
      { nodeType: 'Hash (orders)', cost: 8921.0, rows: 2847391, width: 24 },
    ],
    rawPlan: 'Limit  (cost=48241.20..48241.45 rows=100)',
  },
  planAfter: {
    planId: 'plan-after-001',
    totalCost: 9847.2,
    estimatedRows: 100,
    planningTime: 1.8,
    executionTime: 412.3,
    planNodes: [
      { nodeType: 'Limit', cost: 9847.2, rows: 100, width: 48 },
      { nodeType: 'Sort', cost: 9812.4, rows: 8841, width: 48 },
      { nodeType: 'Hash Inner Join', cost: 4821.0, rows: 8841, width: 48 },
      { nodeType: 'Index Scan (customers)', cost: 1241.0, rows: 182901, width: 32 },
      { nodeType: 'HashAggregate (orders)', cost: 3241.0, rows: 8841, width: 24 },
    ],
    rawPlan: 'Limit  (cost=9812.40..9812.65 rows=100)',
  },
  riskFlags: [
    {
      flagId: 'risk-001',
      level: 'medium',
      code: 'SEMANTIC_CHANGE_NOT_IN',
      message: 'NOT IN replaced with = ANY() — semantically equivalent but verify NULL handling',
      suggestion: 'Add explicit IS NOT NULL check if status column can be NULL',
      affectedClause: 'WHERE',
    },
    {
      flagId: 'risk-002',
      level: 'low',
      code: 'JOIN_TYPE_CHANGED',
      message: 'LEFT JOIN changed to INNER JOIN — customers with no qualifying orders excluded',
      suggestion: 'Confirm that customers with zero orders in date range should be excluded',
      affectedClause: 'JOIN',
    },
    {
      flagId: 'risk-003',
      level: 'info',
      code: 'SUBQUERY_PUSHDOWN',
      message: 'Aggregation pushed into subquery for early row reduction',
      affectedClause: 'FROM',
    },
  ],
  indexSuggestions: [
    {
      suggestionId: 'idx-001',
      tableName: 'orders',
      columns: ['customer_id', 'created_at', 'status'],
      indexType: 'composite',
      estimatedSpeedup: 6.8,
      createStatement: 'CREATE INDEX CONCURRENTLY orders_cust_date_status_idx ON orders (customer_id, created_at, status);',
      rationale: 'Composite index eliminates sequential scan on 2.8M row orders table by covering all WHERE and JOIN conditions',
    },
    {
      suggestionId: 'idx-002',
      tableName: 'customers',
      columns: ['is_active', 'customer_id'],
      indexType: 'composite',
      estimatedSpeedup: 2.1,
      createStatement: 'CREATE INDEX CONCURRENTLY customers_active_id_idx ON customers (is_active, customer_id) WHERE is_active = true;',
      rationale: 'Partial index on active customers reduces index size by ~40% and speeds up the active customer filter',
    },
  ],
  businessImpacts: [
    { category: 'performance', summary: '6.9× faster query execution', detail: 'Estimated execution time drops from 2,841ms to 412ms based on planner cost model', estimatedSavingPct: 85 },
    { category: 'cost', summary: 'Reduced compute cost', detail: 'Lower CPU and I/O usage on database host — significant at high query frequency', estimatedSavingPct: 72 },
    { category: 'scalability', summary: 'Scales to 10M+ orders', detail: 'Subquery pushdown and index usage means cost grows sub-linearly with table size' },
  ],
  explanation: 'The primary bottleneck was a Hash Left Join followed by a full aggregation on 2.8M rows. By pushing the aggregation into a derived table, we reduce the join input from 2.8M to ~8,841 rows. Changing NOT IN to = ANY() enables index usage. The LEFT JOIN → INNER JOIN change is a semantic simplification valid given the WHERE clause already filters out NULLs.',
  optimizationTechniques: ['Subquery pushdown', 'Join type simplification', 'NOT IN → = ANY() rewrite', 'Early aggregation', 'Composite index suggestion'],
  costReductionPct: 79.6,
  executionTimeDeltaMs: -2429.4,
  createdAt: '2026-05-01T12:47:33Z',
};

export const MOCK_ANALYTICS_RESULT: AnalyticsResult = {
  dialect: 'postgresql',
  schemaId: 'sample-schema-001',
  queryId: 'analytics-0938',
  traceId: 'trc-a2b4c8d1',
  question: 'Which product categories generated the highest revenue last month?',
  generatedSql: `SELECT
  cat.name                           AS category_name,
  COUNT(DISTINCT o.order_id)         AS total_orders,
  SUM(oi.quantity)                   AS units_sold,
  SUM(oi.line_total)                 AS gross_revenue,
  ROUND(AVG(oi.unit_price), 2)       AS avg_unit_price
FROM categories cat
JOIN products p      ON p.category_id = cat.category_id
JOIN order_items oi  ON oi.product_id = p.product_id
JOIN orders o        ON o.order_id = oi.order_id
WHERE o.created_at >= date_trunc('month', NOW() - INTERVAL '1 month')
  AND o.created_at <  date_trunc('month', NOW())
  AND o.status NOT IN ('cancelled', 'refunded')
GROUP BY cat.category_id, cat.name
ORDER BY gross_revenue DESC
LIMIT 25;`,
  confidenceScore: 87,
  identifiedTables: ['categories', 'products', 'order_items', 'orders'],
  resultColumns: [
    { name: 'category_name', type: 'text' },
    { name: 'total_orders', type: 'number' },
    { name: 'units_sold', type: 'number' },
    { name: 'gross_revenue', type: 'number' },
    { name: 'avg_unit_price', type: 'number' },
  ],
  resultRows: [
    { category_name: 'Consumer Electronics', total_orders: 48291, units_sold: 91847, gross_revenue: 8294817.42, avg_unit_price: 90.32 },
    { category_name: 'Apparel & Accessories', total_orders: 73841, units_sold: 198420, gross_revenue: 5918234.18, avg_unit_price: 29.83 },
    { category_name: 'Home & Garden', total_orders: 31028, units_sold: 84920, gross_revenue: 4812019.55, avg_unit_price: 56.67 },
    { category_name: 'Sports & Outdoors', total_orders: 22814, units_sold: 61238, gross_revenue: 3941028.90, avg_unit_price: 64.35 },
    { category_name: 'Beauty & Personal Care', total_orders: 58291, units_sold: 142918, gross_revenue: 2847391.22, avg_unit_price: 19.92 },
    { category_name: 'Books & Media', total_orders: 41028, units_sold: 89241, gross_revenue: 1928401.18, avg_unit_price: 21.61 },
    { category_name: 'Toys & Games', total_orders: 18471, units_sold: 47291, gross_revenue: 1482019.44, avg_unit_price: 31.33 },
    { category_name: 'Automotive Parts', total_orders: 9284, units_sold: 18492, gross_revenue: 1284019.77, avg_unit_price: 69.44 },
    { category_name: 'Office Supplies', total_orders: 29841, units_sold: 118291, gross_revenue: 984019.33, avg_unit_price: 8.32 },
    { category_name: 'Pet Supplies', total_orders: 14821, units_sold: 38291, gross_revenue: 812019.88, avg_unit_price: 21.20 },
  ],
  totalRows: 25,
  executionTimeMs: 284,
  explanation: 'I identified 4 tables needed for this query: categories (for names), products (to link categories to items), order_items (for revenue and quantity), and orders (for date filtering and status). I applied a date_trunc window for "last month" and excluded cancelled/refunded orders to reflect true revenue.',
  isReadOnly: true,
  traceability: [
    { stepId: 'trace-001', label: 'Intent classification', detail: 'Classified as revenue aggregation by category with temporal filter', status: 'completed' },
    { stepId: 'trace-002', label: 'Table identification', detail: 'Matched "product categories" → categories, "revenue" → order_items.line_total, "last month" → date_trunc window', status: 'completed' },
    { stepId: 'trace-003', label: 'Join path resolution', detail: 'categories → products → order_items → orders via FK constraints', status: 'completed' },
    { stepId: 'trace-004', label: 'Safety validation', detail: 'Generated SQL is SELECT-only — read-only constraint satisfied', status: 'completed' },
    { stepId: 'trace-005', label: 'Syntax validation', detail: 'PostgreSQL dialect syntax verified against parser', status: 'completed' },
    { stepId: 'trace-006', label: 'Execution', detail: 'Query executed in sandbox — 25 rows returned in 284ms', status: 'completed' },
  ],
  createdAt: '2026-05-01T12:51:07Z',
};

export const MOCK_HISTORY: HistoryEntry[] = [
  { entryId: 'hist-001', type: 'optimization', title: 'Customer lifetime value aggregation', status: 'completed', confidenceScore: 91, costReductionPct: 79.6, createdAt: '2026-05-01T12:47:33Z', dialect: 'postgresql' },
  { entryId: 'hist-002', type: 'analytics', title: 'Top categories by revenue last month', status: 'completed', confidenceScore: 87, createdAt: '2026-05-01T12:51:07Z', dialect: 'postgresql' },
  { entryId: 'hist-003', type: 'optimization', title: 'Product inventory join with categories', status: 'completed', confidenceScore: 94, costReductionPct: 61.2, createdAt: '2026-04-30T16:22:11Z', dialect: 'postgresql' },
  { entryId: 'hist-004', type: 'analytics', title: 'Daily active customers past 30 days', status: 'failed', confidenceScore: 42, createdAt: '2026-04-30T14:08:44Z', dialect: 'postgresql' },
  { entryId: 'hist-005', type: 'optimization', title: 'Order fulfillment latency report', status: 'completed', confidenceScore: 88, costReductionPct: 44.8, createdAt: '2026-04-29T11:33:20Z', dialect: 'postgresql' },
];

export const SAMPLE_SQL_QUERIES = [
  {
    id: 'sample-001',
    label: 'Customer LTV aggregation',
    sql: `SELECT c.full_name, c.email, COUNT(o.order_id) AS order_count,
  SUM(o.total_amount) AS lifetime_value
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.is_active = true
  AND o.created_at >= '2026-01-01' AND o.status NOT IN ('cancelled', 'refunded')
GROUP BY c.customer_id, c.full_name, c.email
ORDER BY lifetime_value DESC
LIMIT 100;`,
  },
  {
    id: 'sample-002',
    label: 'Top products by revenue',
    sql: `SELECT p.name, p.sku, SUM(oi.line_total) AS revenue,
  COUNT(DISTINCT o.order_id) AS order_count
FROM products p
JOIN order_items oi ON oi.product_id = p.product_id
JOIN orders o ON o.order_id = oi.order_id
WHERE o.status = 'completed'
  AND o.created_at >= NOW() - INTERVAL '90 days'
GROUP BY p.product_id, p.name, p.sku
ORDER BY revenue DESC
LIMIT 50;`,
  },
  {
    id: 'sample-003',
    label: 'Order funnel by region',
    sql: `SELECT region_code,
  COUNT(*) FILTER (WHERE status = 'processing') AS processing,
  COUNT(*) FILTER (WHERE status = 'shipped') AS shipped,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed,
  COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled
FROM orders
WHERE created_at >= '2026-04-01'
GROUP BY region_code
ORDER BY completed DESC;`,
  },
];

export const NL_SUGGESTIONS = [
  'Which customers spent the most last quarter?',
  'Show daily order volume for the past 30 days',
  'What is the average order value by customer tier?',
  'Which product categories have the highest return rate?',
  'List orders that shipped more than 5 days after placement',
  'Top 10 products by units sold this month',
];