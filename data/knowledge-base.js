window.SNOWPREP_KB = {
  sampleProfile: {
    company: "Snowflake / Stripe-scale FinTech",
    companyType: "Product Company",
    jobTitle: "Senior Snowflake Data Engineer",
    totalExp: 5,
    snowflakeExp: 3,
    interviewDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    rounds: ["Technical", "System Design", "Coding", "Managerial"],
    weakAreas: ["System Design", "Query Optimization", "Python"],
    resumeText: `ALEXANDER CHEN
Senior Data Engineer | Snowflake, DBT, Airflow, AWS, SQL, Python

EXPERIENCE
Data Engineer II — FinCore Analytics (2022 - Present)
- Migrated 18TB of legacy Oracle/Redshift workloads into Snowflake on AWS, reducing nightly batch SLA from 6 hours to 45 minutes.
- Built ELT pipelines using DBT (incremental models, snapshots for SCD Type 2) and Apache Airflow.
- Implemented CDC ingestion using AWS DMS -> S3 -> Snowpipe -> Snowflake Streams & Tasks.
- Tuned virtual warehouses (multi-cluster auto-scaling, resource monitors) saving 28% monthly Snowflake credit spend.
- Modeled star schemas and conformed dimensions for Finance & Risk reporting.

Data Engineer — CloudPulse Retail (2020 - 2022)
- Developed Python + PySpark ETL jobs on AWS Glue and EMR feeding Snowflake staging layers.
- Built SQL data quality frameworks and automated schema drift alerts.

SKILLS
Snowflake, SQL, DBT, Apache Airflow, AWS (S3, DMS, Glue, Lambda), Python, Data Modeling (Kimball, SCD Type 2), Git, CI/CD, Terraform (basic).`,
    jdText: `We are hiring a Senior Snowflake Data Engineer to scale our multi-terabyte financial data platform.

Responsibilities:
- Architect high-throughput near-real-time and batch ingestion pipelines into Snowflake (Snowpipe, Snowpipe Streaming, Kafka, Streams & Tasks).
- Optimize Snowflake query performance using micro-partition pruning, clustering keys, search optimization service, and warehouse sizing.
- Design dimensional and Data Vault / Kimball data models using DBT Core/Cloud.
- Implement robust CDC patterns, Time Travel / Fail-safe recovery, and RBAC / Dynamic Data Masking governance.
- Collaborate with platform teams on Terraform IaC, CI/CD, and Python-based data tooling.

Requirements:
- 4+ years of Data Engineering experience with 2+ years deep hands-on Snowflake.
- Expert SQL, Python, DBT, Airflow, and AWS/cloud data lake integration (Iceberg / External Tables).
- Strong System Design skills for 10TB+/day scale and FinOps cost optimization.`
  },

  skillCatalog: [
    { name: "Snowflake Architecture", category: "Snowflake", priority: "High", keywords: ["snowflake", "architecture", "virtual warehouse", "micro-partition"] },
    { name: "Query Optimization & Pruning", category: "Snowflake", priority: "High", keywords: ["query optimization", "pruning", "clustering", "search optimization", "performance"] },
    { name: "Streams & Tasks", category: "Snowflake", priority: "High", keywords: ["streams", "tasks", "serverless tasks"] },
    { name: "Snowpipe & Streaming", category: "Snowflake", priority: "High", keywords: ["snowpipe", "streaming", "kafka", "ingestion"] },
    { name: "CDC Patterns", category: "ETL", priority: "High", keywords: ["cdc", "change data capture", "dms", "merge", "scd"] },
    { name: "DBT (Incremental & Snapshots)", category: "DBT", priority: "High", keywords: ["dbt", "incremental", "snapshot", "jinja"] },
    { name: "Data Modeling (Kimball / SCD2)", category: "Data Modeling", priority: "High", keywords: ["data modeling", "kimball", "star schema", "scd", "data vault"] },
    { name: "RBAC & Data Governance", category: "Snowflake", priority: "High", keywords: ["rbac", "masking", "governance", "row access"] },
    { name: "Time Travel & Zero-Copy Cloning", category: "Snowflake", priority: "High", keywords: ["time travel", "zero-copy", "cloning", "fail-safe"] },
    { name: "Apache Airflow", category: "Airflow", priority: "Medium", keywords: ["airflow", "dag", "orchestration"] },
    { name: "Python & Snowpark", category: "Python", priority: "Medium", keywords: ["python", "snowpark", "pyspark", "pandas"] },
    { name: "AWS / Cloud Data Lake (S3 / Iceberg)", category: "System Design", priority: "High", keywords: ["aws", "s3", "iceberg", "external tables", "data lake"] },
    { name: "Terraform & CI/CD", category: "DevOps", priority: "Medium", keywords: ["terraform", "ci/cd", "github actions", "jenkins"] },
    { name: "FinOps & Cost Optimization", category: "Snowflake", priority: "High", keywords: ["cost", "finops", "resource monitor", "credit", "auto-suspend"] },
    { name: "BI / Tableau / Looker", category: "BI", priority: "Low", keywords: ["tableau", "looker", "power bi"] }
  ],

  companyProfiles: {
    "Product Company": {
      focus: ["System Design", "Query Optimization", "Cost Governance", "Data Modeling"],
      weights: { "System Design": 30, "Snowflake Internals": 30, "SQL & Modeling": 25, "Behavioral": 15 },
      advice: "Product companies test deep ownership: expect whiteboard system design (10TB/day ingestion, latency vs. cost tradeoffs) and Snowflake internals (pruning, spilling, warehouse contention)."
    },
    "Service Company": {
      focus: ["SQL", "ETL / ELT", "Client Scenarios", "Migration Patterns"],
      weights: { "SQL & ETL": 40, "Snowflake Features": 30, "Migration & Support": 20, "Behavioral": 10 },
      advice: "Service & consulting firms focus on hands-on SQL transformations, Oracle/Teradata-to-Snowflake migrations, DBT/Airflow integration, and handling ambiguous client requirements."
    },
    "Startup": {
      focus: ["End-to-End Ownership", "Speed & Pragmatism", "DBT + Airflow", "FinOps"],
      weights: { "Full-Stack ELT": 35, "System Design": 25, "Python & Automation": 25, "Culture Fit": 15 },
      advice: "Startups want builders who can own ingestion, modeling, orchestration, and cost control solo. Emphasize shipping fast without blowing up Snowflake credit bills."
    },
    "FAANG": {
      focus: ["Data Structures & SQL Coding", "Distributed Systems", "Scale & Reliability", "STAR Behavioral"],
      weights: { "SQL & Python Coding": 35, "Distributed System Design": 35, "Data Modeling": 15, "Leadership/STAR": 15 },
      advice: "FAANG loops heavily weight live SQL/Python coding, petabyte-scale pipeline design, idempotency, backfilling strategies, and crisp STAR behavioral stories."
    },
    "Consulting": {
      focus: ["Architecture Advisory", "Governance & RBAC", "Cost Optimization", "Stakeholder Communication"],
      weights: { "Architecture & Governance": 35, "Snowflake Best Practices": 30, "SQL & Modeling": 20, "Executive Comms": 15 },
      advice: "Consulting interviews test your ability to justify architectural choices to CTOs/VPs, design multi-env RBAC, and diagnose runaway warehouse costs."
    }
  },

  personas: {
    "Friendly Interviewer": {
      tone: "encouraging and collaborative",
      style: "Gives gentle hints if you miss an edge case and focuses on how you think through problems.",
      intro: "Hi! Excited to chat with you today. Don't worry about memorizing syntax — I'm mostly interested in how you reason about Snowflake data engineering."
    },
    "Strict Architect": {
      tone: "rigorous, detail-oriented, and skeptical of buzzwords",
      style: "Probes internals (micro-partitions, remote disk spilling, lock contention, clustering depth) and challenges every design assumption.",
      intro: "Let's skip the fluff. When you claim Snowflake experience on your resume, I expect you to explain what happens under the hood. Let's begin."
    },
    "FAANG Interviewer": {
      tone: "structured, bar-raiser, and scale-obsessed",
      style: "Pushes for edge cases, idempotency, backfills, SLAs, and quantified business impact using STAR.",
      intro: "We have 45 minutes and a lot to cover: scale, failure modes, and measurable impact. Keep your answers crisp and structured."
    },
    "Startup CTO": {
      tone: "fast-paced, pragmatic, and ROI-focused",
      style: "Cares about time-to-value, credit cost, small-team maintainability, and avoiding over-engineering.",
      intro: "We're a lean team processing growing event data. I care about what ships reliably tomorrow without burning our runway on compute."
    },
    "Hiring Manager": {
      tone: "balanced between technical depth, ownership, and team collaboration",
      style: "Evaluates cross-functional communication, mentoring, incident handling, and alignment with the team's roadmap.",
      intro: "Thanks for joining! I'd love to understand your past projects, how you collaborate with analysts and product teams, and how you handle production incidents."
    }
  },

  adaptiveQuestions: {
    "Snowflake": {
      "Easy": [
        { q: "What is a Virtual Warehouse in Snowflake, and how does it differ from storage?", a: "A Virtual Warehouse is an MPP compute cluster (XS to 6XL) that executes queries and DML. Storage is decoupled in cloud object storage (S3/Azure Blob/GCS), so multiple warehouses can query the same data concurrently without contention." },
        { q: "Explain the difference between Permanent, Transient, and Temporary tables.", a: "Permanent tables have Time Travel (up to 90 days Enterprise) + 7-day Fail-safe. Transient tables have Time Travel (0-1 day) and NO Fail-safe (ideal for staging/ETL). Temporary tables exist only for the session and have no Fail-safe." },
        { q: "What is Zero-Copy Cloning and when would you use it?", a: "Zero-Copy Cloning creates a metadata-only copy of a database, schema, or table pointing to the same underlying micro-partitions. Only new/modified partitions incur storage cost. Great for dev/QA environments and pre-release backups." }
      ],
      "Hard": [
        { q: "How does Snowflake micro-partitioning work, and how does pruning improve performance?", a: "Snowflake automatically divides tables into contiguous 50–500 MB (uncompressed) immutable micro-partitions stored in columnar format. Cloud Services stores min/max metadata per column. During queries, the optimizer skips irrelevant micro-partitions (pruning), dramatically reducing I/O." },
        { q: "When should you define a Clustering Key, and what are the tradeoffs?", a: "Use Clustering Keys on multi-TB tables where natural ingestion order doesn't match common filter/join predicates (high clustering depth). Tradeoff: automatic reclustering consumes serverless credits, so only cluster tables with frequent selective queries." },
        { q: "Explain Snowflake's 3-tier caching architecture.", a: "1) Result Cache (24h, Cloud Services, free if underlying data & role match), 2) Local Disk / Warehouse SSD Cache (persists while warehouse is running; lost on suspend), 3) Remote Storage (S3/Blob/GCS)." }
      ],
      "Super Hard": [
        { q: "A query is spilling to Remote Storage in Query Profile. Diagnose root causes and propose 4 concrete fixes.", a: "Remote spilling means warehouse local SSD is exhausted (large joins, high-cardinality GROUP BY/WINDOW, data skew). Fixes: 1) Scale up warehouse size for more RAM/SSD, 2) Filter earlier / reduce columns before join, 3) Fix join skew or broadcast smaller table, 4) Break complex CTEs into transient staging tables." },
        { q: "Design a multi-tenant Snowflake governance model with RBAC, Dynamic Data Masking, and Row Access Policies.", a: "Use functional roles (ANALYST_FIN) mapped to access roles (AR_RAW_READ) following least privilege. Attach Row Access Policies using CURRENT_ROLE() or mapping tables for tenant isolation, and Dynamic Masking Policies for PII columns." }
      ]
    },
    "SQL": {
      "Easy": [
        { q: "What is the difference between RANK(), DENSE_RANK(), and ROW_NUMBER()?", a: "ROW_NUMBER assigns unique sequential integers. RANK leaves gaps on ties (1,1,3). DENSE_RANK does not leave gaps on ties (1,1,2)." },
        { q: "Explain QUALIFY in Snowflake SQL.", a: "QUALIFY filters the results of window functions directly without needing an outer subquery/CTE (e.g., QUALIFY ROW_NUMBER() OVER (PARTITION BY id ORDER BY updated_at DESC) = 1)." }
      ],
      "Hard": [
        { q: "How do you deduplicate a 500M-row table in Snowflake with minimal credit usage?", a: "Use QUALIFY ROW_NUMBER() OVER (PARTITION BY pk ORDER BY updated_at DESC) = 1 into a new table using CTAS or INSERT OVERWRITE, rather than row-by-row DELETEs which rewrite entire micro-partitions." },
        { q: "Explain the difference between UNION and UNION ALL in terms of execution cost.", a: "UNION performs a global distinct/sort across all columns to remove duplicates, causing heavy memory/spilling. UNION ALL simply concatenates streams." }
      ],
      "Super Hard": [
        { q: "Write a SQL pattern to handle late-arriving facts and out-of-order CDC events using MERGE without losing history.", a: "Stage incoming batch deduplicated by business_key keeping latest event_ts; in MERGE ON target.key = src.key, add AND src.event_ts >= target.event_ts on WHEN MATCHED UPDATE so stale late events never overwrite newer state, or route to SCD2 history." }
      ]
    },
    "Python": {
      "Easy": [
        { q: "When would you use Snowpark Python vs. external PySpark?", a: "Use Snowpark Python when data already lives in Snowflake and you want pushdown execution inside Snowflake warehouses without moving data or managing Spark clusters." },
        { q: "What is the difference between a list, tuple, and generator in Python?", a: "Lists are mutable, tuples are immutable, and generators yield items lazily one at a time using O(1) memory — ideal for streaming large files." }
      ],
      "Hard": [
        { q: "How do you optimize Python UDFs / UDTFs in Snowflake?", a: "Use Vectorized Python UDFs (batching via pandas DataFrames/Series) instead of scalar row-by-row UDFs to amortize serialization overhead." },
        { q: "How do you implement idempotent retries with exponential backoff in a Python ingestion script?", a: "Catch transient network/429/503 errors, sleep base * (2 ** attempt) + jitter, cap max retries, and use deterministic target partition/file keys or MERGE so retries don't duplicate records." }
      ],
      "Super Hard": [
        { q: "Design a Python-based metadata-driven ingestion framework for 200+ heterogeneous sources into Snowflake.", a: "Store source configs (schema, watermark column, schedule, SLA) in a control table; use Python asyncio/ThreadPoolExecutor to extract chunks to S3 Parquet, trigger Snowpipe/COPY INTO with ON_ERROR=CONTINUE + validation logging, and update watermarks atomically." }
      ]
    },
    "ETL": {
      "Easy": [
        { q: "What is the difference between ETL and ELT in modern Snowflake stacks?", a: "ETL transforms data before loading (e.g., Spark/Informatica). ELT loads raw data into Snowflake first (S3 -> Snowpipe/COPY) and transforms using Snowflake compute (SQL/DBT)." },
        { q: "Compare COPY INTO vs. Snowpipe.", a: "COPY INTO is batch-triggered on a user-managed Virtual Warehouse. Snowpipe is event-driven/serverless for continuous micro-batch loading." }
      ],
      "Hard": [
        { q: "How do Snowflake Streams and Tasks work together for incremental CDC?", a: "A Stream tracks DML offsets (METADATA$ACTION, METADATA$ISUPDATE) on a source table. A Task runs on a schedule with WHEN SYSTEM$STREAM_HAS_DATA('my_stream') so compute only fires when new changes exist." },
        { q: "How do you handle schema drift in automated ingestion pipelines?", a: "Use INFER_SCHEMA + ENABLE_SCHEMA_EVOLUTION = TRUE on target tables, or land semi-structured JSON into a VARIANT column and parse downstream with views/DBT." }
      ],
      "Super Hard": [
        { q: "Design a zero-data-loss backfill strategy for a 3-year historical table without disrupting live CDC.", a: "Clone production table for validation, pause downstream Tasks, load historical partitions into a staging table using COPY INTO, MERGE with event_ts guard so historical rows don't overwrite newer CDC state, verify row counts/checksums, then resume Tasks." }
      ]
    },
    "Airflow": {
      "Easy": [
        { q: "What is the difference between Snowflake Tasks and Apache Airflow?", a: "Snowflake Tasks are native, SQL-centric DAGs inside Snowflake. Airflow is an external Python orchestrator that coordinates cross-system workflows (APIs, S3, Spark, DBT, Snowflake, Slack)." }
      ],
      "Hard": [
        { q: "How do you prevent Airflow from overloading a Snowflake Virtual Warehouse?", a: "Use Airflow Pools to limit concurrent Snowflake tasks, configure warehouse max_concurrency_level, and separate ETL vs. BI warehouses." }
      ],
      "Super Hard": [
        { q: "Design a dynamic, idempotent Airflow DAG architecture using execution_date / logical_date and Snowflake.", a: "Pass {{ ds }} as a parameter to SnowflakeOperator/DBT, use DELETE+INSERT or MERGE scoped to logical_date partitions, enable SLA callbacks, and avoid top-level DB calls in DAG parsing." }
      ]
    },
    "DBT": {
      "Easy": [
        { q: "What are the 4 main DBT materializations?", a: "View, Table, Incremental, and Ephemeral (plus Materialized View / Dynamic Table support)." }
      ],
      "Hard": [
        { q: "How do DBT Incremental Models work under the hood in Snowflake?", a: "On full-refresh it runs CTAS. On incremental runs, is_incremental() filters new records and DBT executes either MERGE (if unique_key is set), delete+insert, or append." },
        { q: "How do DBT Snapshots implement SCD Type 2?", a: "Snapshots track dbt_valid_from and dbt_valid_to using timestamp or check strategy, closing old records and inserting new versions when tracked columns change." }
      ],
      "Super Hard": [
        { q: "Your DBT incremental model on a 2B-row table is taking 90 minutes. How do you optimize it in Snowflake?", a: "1) Add lookback predicate on clustered date column so MERGE prunes target micro-partitions, 2) Switch strategy to delete+insert on partition_by date, 3) Ensure unique_key isn't causing full table scan, 4) Use larger dedicated DBT warehouse temporarily." }
      ]
    },
    "Data Modeling": {
      "Easy": [
        { q: "Compare Star Schema vs. Snowflake Schema (data modeling concept).", a: "Star Schema has denormalized dimension tables (fewer joins, faster BI). Snowflake Schema normalizes dimensions into sub-dimensions (less redundancy, more joins)." }
      ],
      "Hard": [
        { q: "How do you implement SCD Type 2 in Snowflake and query point-in-time state?", a: "Maintain effective_from, effective_to (9999-12-31 for current), and is_current flag. Query point-in-time via WHERE txn_date BETWEEN effective_from AND effective_to." }
      ],
      "Super Hard": [
        { q: "When would you choose Kimball vs. Data Vault 2.0 vs. One Big Table (OBT) on Snowflake?", a: "Kimball for governed BI & clear business processes; Data Vault 2.0 for auditable multi-source enterprise integration (Hubs/Links/Satellites); OBT for ultra-fast BI tools on columnar storage where storage is cheap." }
      ]
    },
    "System Design": {
      "Easy": [
        { q: "What components are needed for a basic AWS S3 -> Snowflake batch pipeline?", a: "S3 bucket, Storage Integration (IAM Role), External Stage, File Format, COPY INTO command, and Task/Airflow scheduler." }
      ],
      "Hard": [
        { q: "Design a multi-warehouse workload isolation strategy for Ingestion, Transformation, and BI.", a: "Separate WH_INGEST (XS/S, auto-suspend 60s), WH_TRANSFORM (M/L scaled for DBT), WH_BI (multi-cluster 1-4 Economy/Standard scaling for concurrent users), each with Resource Monitors." }
      ],
      "Super Hard": [
        { q: "Design a Snowflake architecture handling 10TB daily ingestion with near real-time reporting (<1 min latency).", a: "Use Kafka -> Kafka Connect / Snowpipe Streaming (row-level ingestion bypassing S3 staging latency) -> Landing Table -> Dynamic Tables (target_lag='1 minute') or Streams+Serverless Tasks -> Gold Reporting Layer. Isolate BI on multi-cluster WH, enable Result Cache & Search Optimization for point lookups, and enforce retention/transient staging to control cost." }
      ]
    }
  },

  predictions: {
    top25: [
      "Explain Snowflake's 3-layer decoupled architecture (Storage, Compute, Cloud Services).",
      "How do micro-partitions and metadata pruning work in Snowflake?",
      "Virtual Warehouse scaling up vs. scaling out (multi-cluster).",
      "Difference between Permanent, Transient, and Temporary tables.",
      "Explain Time Travel and Fail-safe — and their cost implications.",
      "How does Zero-Copy Cloning work internally?",
      "Compare COPY INTO vs. Snowpipe vs. Snowpipe Streaming.",
      "How do Streams and Tasks work together for CDC?",
      "Explain Snowflake's 3 caching layers (Result, Local SSD, Remote).",
      "How do you diagnose and fix a slow Snowflake query in Query Profile?",
      "When to use Clustering Keys vs. Search Optimization Service?",
      "Difference between Snowflake Tasks and Apache Airflow.",
      "Explain DBT Incremental Models (merge vs. delete+insert).",
      "How do you implement SCD Type 2 in Snowflake / DBT?",
      "How do you handle semi-structured JSON (VARIANT, FLATTEN)?",
      "Explain RBAC, Dynamic Data Masking, and Row Access Policies.",
      "How do you optimize Snowflake credit costs (FinOps)?",
      "Explain QUALIFY and window functions (ROW_NUMBER vs. RANK).",
      "How do you handle late-arriving data and idempotent backfills?",
      "Explain External Tables vs. Apache Iceberg Tables in Snowflake.",
      "How do you prevent warehouse queueing and spilling to remote disk?",
      "Explain Dynamic Tables and when they replace Streams + Tasks.",
      "How do you handle schema evolution / schema drift in Snowpipe?",
      "Explain Storage Integration and secure AWS S3 connectivity.",
      "Walk through your most complex Snowflake production incident."
    ],
    rareDangerous: [
      "What happens to micro-partition clustering if you run frequent single-row UPDATE/DELETEs on a 10TB table?",
      "Why might a query STILL fail to use the Result Cache even if the exact SQL text was run 5 minutes ago?",
      "Explain Transaction/Lock contention when multiple Tasks or MERGE statements target the same table.",
      "How does Snowpipe billing work (per-file overhead) and how can tiny files bankrupt your pipeline?",
      "What is the difference between MAX_CONCURRENCY_LEVEL and multi-cluster warehouse scaling?",
      "Why can adding a Clustering Key actually INCREASE your Snowflake bill without speeding up queries?",
      "Explain how Data Sharing works across regions/clouds (Replication & Failover Groups).",
      "What happens to Time Travel storage when a Zero-Copy Clone is modified or dropped?"
    ]
  },

  systemDesignBlueprints: [
    {
      id: "cdc",
      title: "CDC Pipeline Design (OLTP -> Snowflake)",
      sla: "5–15 min freshness",
      flow: ["PostgreSQL / Oracle", "AWS DMS / Debezium", "S3 Parquet (Partitioned)", "Snowpipe", "Raw Table + Stream", "Serverless Task (MERGE)", "SCD2 Gold Layer"],
      keyDecisions: [
        "Use Transient tables for Raw/Staging to avoid 7-day Fail-safe storage charges.",
        "Guard MERGE with `src.op_ts >= tgt.op_ts` to protect against out-of-order CDC messages.",
        "Use `SYSTEM$STREAM_HAS_DATA()` on Tasks so warehouses don't spin up on empty intervals."
      ],
      pitfalls: ["Tiny file syndrome in S3 causing high Snowpipe per-file overhead", "Unbounded Stream staleness if Task fails for > retention period"]
    },
    {
      id: "realtime",
      title: "10TB/Day Near Real-Time Ingestion (<60s SLA)",
      sla: "< 1 minute end-to-end",
      flow: ["Producers", "Apache Kafka", "Snowpipe Streaming SDK", "Landing Table", "Dynamic Tables (1m lag)", "Multi-Cluster BI Warehouse"],
      keyDecisions: [
        "Snowpipe Streaming writes rows directly via API, bypassing S3 file staging latency.",
        "Dynamic Tables declaratively manage incremental refreshes without manual Stream+Task plumbing.",
        "Separate WH_TRANSFORM from WH_BI to prevent dashboard spikes from starving ingestion."
      ],
      pitfalls: ["Using standard Snowpipe for sub-minute SLAs", "Running heavy joins inside Dynamic Tables without clustering keys"]
    },
    {
      id: "datalake",
      title: "Data Lake (S3 / Iceberg) -> Snowflake",
      sla: "Hybrid Lakehouse",
      flow: ["Spark / Flink", "S3 Apache Iceberg", "Snowflake Iceberg Tables", "Cross-Engine Catalog", "DBT / BI Consumers"],
      keyDecisions: [
        "Use Snowflake-managed or Glue-catalog Iceberg tables for open format interoperability without duplicating 100TB+ data.",
        "Materialize hot aggregated Gold marts natively in Snowflake for maximum pruning & result cache speed."
      ],
      pitfalls: ["Querying uncompacted small Parquet files via External Tables", "Missing partition pruning predicates"]
    },
    {
      id: "multicloud",
      title: "Multi-Cloud & DR Architecture (AWS + Azure)",
      sla: "RPO < 15m, RTO < 30m",
      flow: ["Primary Account (AWS)", "Replication & Failover Group", "Secondary Account (Azure)", "Client Redirect URL", "Cross-Region Data Sharing"],
      keyDecisions: [
        "Use Failover Groups to replicate databases, roles, users, and warehouses atomically.",
        "Use Connection Objects (Client Redirect) so BI tools & apps don't change connection strings during failover."
      ],
      pitfalls: ["Forgetting to replicate RBAC roles/grants alongside databases", "High cross-cloud egress costs on frequent full refreshes"]
    },
    {
      id: "finops",
      title: "Enterprise Cost Optimization (FinOps)",
      sla: "30–45% Credit Reduction",
      flow: ["ACCOUNT_USAGE.QUERY_HISTORY", "Tagging & Cost Attribution", "Auto-Suspend (60s)", "Resource Monitors", "Query & Clustering Tuning"],
      keyDecisions: [
        "Set auto-suspend = 60s on ETL/ad-hoc warehouses; keep 5–10m only if SSD cache hit rate justifies it.",
        "Enforce STATEMENT_TIMEOUT_IN_SECONDS to kill runaway cross-joins.",
        "Audit `WAREHOUSE_LOAD_HISTORY` and `AUTOMATIC_CLUSTERING_HISTORY` weekly."
      ],
      pitfalls: ["Setting auto-suspend to 0 or 30s on BI warehouses causing constant cold SSD cache", "Over-clustering low-query tables"]
    }
  ],

  revisionNotes: {
    snowflake25: [
      "1. 3-Layer Architecture: Cloud Services (auth, optimizer, metadata), Compute (Virtual Warehouses), Storage (immutable micro-partitions).",
      "2. Micro-partitions: 50–500MB uncompressed columnar units; immutable (updates rewrite whole partitions).",
      "3. Pruning: Optimizer uses min/max metadata in Cloud Services to skip partitions.",
      "4. Clustering Keys: Only for multi-TB tables with high clustering depth & frequent selective filters.",
      "5. Search Optimization Service: Point lookups (=, IN) on high-cardinality non-clustered columns.",
      "6. Result Cache: 24h in Cloud Services, free, requires identical SQL + unchanged data + same role.",
      "7. Local SSD Cache: Warehouse-bound; lost when warehouse suspends.",
      "8. Scale Up vs Scale Out: Up = complex queries/spilling; Out = high concurrency/queuing.",
      "9. Permanent vs Transient vs Temporary: Fail-safe (7d vs 0 vs 0), Time Travel (90d vs 1d vs 1d).",
      "10. Zero-Copy Cloning: Metadata pointer; storage billed only for divergent micro-partitions.",
      "11. Time Travel: `AT(TIMESTAMP => ...)` or `UNDROP TABLE`; max 90 days on Enterprise.",
      "12. Streams: Offset pointer tracking inserts/updates/deletes; becomes stale if unconsumed past retention.",
      "13. Tasks: Serverless or warehouse-backed SQL/SP scheduler; use `SYSTEM$STREAM_HAS_DATA()`.",
      "14. Dynamic Tables: Declarative continuous transformation with `TARGET_LAG`.",
      "15. Snowpipe: Serverless event-driven micro-batching; watch out for small-file overhead.",
      "16. Snowpipe Streaming: Low-latency row-level ingestion via SDK/Kafka without S3 staging.",
      "17. VARIANT: Semi-structured data up to 16MB/row; query with `col:key::type` and `LATERAL FLATTEN`.",
      "18. Storage Integration: IAM role-based S3 access without hardcoded AWS keys.",
      "19. Resource Monitors: Credit quotas with notify, suspend, and suspend_immediate actions.",
      "20. RBAC: Functional Roles -> Access Roles -> Securable Objects; SYSADMIN owns objects.",
      "21. Dynamic Data Masking & Row Access Policies: Column/row-level security enforced at query time.",
      "22. Query Profile: Always check Bytes Spilled to Remote Storage, Partitions Scanned vs Total, and Queuing.",
      "23. Iceberg Tables: Open Parquet+Iceberg metadata on external cloud storage.",
      "24. Snowpark: Pushdown Python/Java/Scala execution inside Snowflake compute.",
      "25. ACCOUNT_USAGE vs INFORMATION_SCHEMA: 365-day history (with 45m–3h latency) vs real-time 7–14d."
    ],
    sql20: [
      "1. QUALIFY clause to filter window functions without CTEs.",
      "2. ROW_NUMBER() vs RANK() vs DENSE_RANK() for deduplication and top-N.",
      "3. MERGE INTO for idempotent upserts (watch out for nondeterministic duplicate source keys!).",
      "4. LATERAL FLATTEN(INPUT => variant_col) for exploding JSON arrays.",
      "5. LAG() / LEAD() for sessionization and gap-and-island problems.",
      "6. SUM() OVER (ORDER BY dt ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) for rolling metrics.",
      "7. UNION ALL vs UNION (avoid unnecessary global sort).",
      "8. CTEs vs Temp/Transient tables (Snowflake inlines CTEs unless reused/materialized).",
      "9. GROUPING SETS / ROLLUP / CUBE for multi-level aggregations.",
      "10. ASOF JOIN for time-series / financial tick matching.",
      "11. TRY_CAST / TRY_TO_DATE to prevent pipeline crashes on dirty data.",
      "12. COALESCE vs NVL vs IFNULL.",
      "13. APPROX_COUNT_DISTINCT (HyperLogLog) for ultra-fast cardinality estimates.",
      "14. OBJECT_CONSTRUCT / ARRAY_AGG for building nested payloads.",
      "15. HASH() / MD5() surrogate keys for Kimball & Data Vault.",
      "16. PIVOT / UNPIVOT for reshaping wide/long tables.",
      "17. Recursive CTEs for hierarchy/org-chart traversal.",
      "18. EXISTS vs IN (NULL-safety & semi-join optimization).",
      "19. DATE_TRUNC & TIME_SLICE for bucketing timestamps.",
      "20. COPY INTO ... VALIDATION_MODE = RETURN_ERRORS for dry-run checks."
    ],
    patterns10: [
      "1. Medallion Architecture (Bronze/Raw -> Silver/Conformed -> Gold/Marts).",
      "2. Idempotent Partition Overwrite / Delete+Insert for safe backfills.",
      "3. Late-Arriving Fact & Dimension Handling (watermark + event_ts guard).",
      "4. CDC via Stream + Merge Task with `SYSTEM$STREAM_HAS_DATA()`.",
      "5. Dead-Letter Queue (DLQ) for malformed JSON / failed `COPY INTO` rows.",
      "6. Multi-Warehouse Workload Isolation (Ingest / Transform / BI).",
      "7. Blue-Green / Zero-Copy Clone Swap (`ALTER TABLE ... SWAP WITH ...`).",
      "8. Metadata-Driven Ingestion Control Table + Dynamic Airflow/Task DAG.",
      "9. SCD Type 2 Snapshot Pattern (`dbt snapshot` or `MERGE` effective dates).",
      "10. FinOps Guardrails (Auto-suspend, Statement Timeout, Resource Monitors)."
    ]
  }
};
