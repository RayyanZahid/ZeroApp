"""Idempotent seed function — populates default Enclivia data if tables are empty."""

from app.db import execute, fetchval


async def seed_defaults() -> None:
    """Insert default Mojo data if vault_items is empty. Idempotent."""
    count = await fetchval("SELECT COUNT(*) FROM vault_items")
    if count and count > 0:
        return

    # ── Vault items ──────────────────────────────────────────────────────
    await execute(
        """
        INSERT INTO vault_items (id, category, title, body, importance, archived, created_at, updated_at)
        VALUES
            (gen_random_uuid(), 'goal', 'Prove the Enclivia thesis',
             'Build a bounded functional prototype with a clear first proving surface that demonstrates: context carried forward, durable state formed and updated, workflows coordinated across model interactions, bounded recommendation under uncertainty.',
             'critical', false, NOW(), NOW()),

            (gen_random_uuid(), 'goal', 'User-owned durable personal core',
             'Create an environment where a durable personal core (Mojo) can take root, mature, and endure across changing models, tools, and contexts. Not vendor-bound.',
             'critical', false, NOW(), NOW()),

            (gen_random_uuid(), 'constraint', 'Not starting with sensitive domains',
             'The first implementation is NOT intended for sensitive medical domain or maximum-complexity environments like F1 strategy. Focus on lower-risk, repeated-use context first.',
             'high', false, NOW(), NOW()),

            (gen_random_uuid(), 'constraint', 'Scoped paid mandate, not co-founder',
             'The intended setup is a clearly scoped paid mandate with concrete output. Not a vague exploratory collaboration, and not an open-ended co-founder setup at this stage.',
             'high', false, NOW(), NOW()),

            (gen_random_uuid(), 'reference', 'Health domain insight',
             'From health-related context: isolated readouts and fragmented interactions are far less valuable than a system that can preserve relevance across time. Validates the continuity thesis.',
             'normal', false, NOW(), NOW()),

            (gen_random_uuid(), 'reference', 'F1 strategy insight',
             'From F1 strategy tool: rich data over time and heuristic models work well until an unpredictable discontinuity breaks their value. In those moments, the challenge is bounded recommendation, not prediction.',
             'normal', false, NOW(), NOW()),

            (gen_random_uuid(), 'project', 'Enclivia prototype',
             'Define and build a bounded functional prototype. Make one core system loop tangible and testable. Prove that core system behavior can be made useful, stable, and inspectable.',
             'critical', false, NOW(), NOW()),

            (gen_random_uuid(), 'decision', 'Proving surface: founder strategic workspace',
             'Personal strategic workspace / recurring decision support as the first proving surface. Includes: reviewing priorities, continuing active projects, comparing options, identifying next actions, surfacing open loops.',
             'high', false, NOW(), NOW())
        """
    )

    # ── State entries ────────────────────────────────────────────────────
    await execute(
        """
        INSERT INTO state_entries (id, category, title, detail, confidence, source, updated_at)
        VALUES
            (gen_random_uuid(), 'priority', 'Define and build bounded prototype',
             'One core system loop — context forward, durable state, coordinated workflows, bounded recommendations',
             'high', 'user', NOW()),

            (gen_random_uuid(), 'priority', 'Prove continuity thesis',
             'Show that returning to the system feels materially better than restarting from zero',
             'high', 'user', NOW()),

            (gen_random_uuid(), 'project', 'Enclivia prototype build',
             'Active — seeking technical partner for scoped paid mandate',
             'high', 'user', NOW()),

            (gen_random_uuid(), 'constraint', 'Lower-risk proving surface first',
             'No health, no F1, no high-stakes correctness claims in MVP',
             'high', 'user', NOW()),

            (gen_random_uuid(), 'assumption', 'Vault + Mojo architecture is viable',
             'Durable context (Vault) separated from structured state (Mojo) enables deliberate, inspectable evolution',
             'medium', 'inferred', NOW()),

            (gen_random_uuid(), 'open-question', 'Minimum viable state schema',
             'What is the minimum durable state schema needed to be useful without becoming bloated?',
             'low', 'inferred', NOW()),

            (gen_random_uuid(), 'open-question', 'Review friction tolerance',
             'How much review friction is acceptable in the state update process?',
             'low', 'inferred', NOW())
        """
    )

    # ── State changes ────────────────────────────────────────────────────
    await execute(
        """
        INSERT INTO state_changes (id, change_type, entry_title, description, accepted, created_at)
        VALUES
            (gen_random_uuid(), 'added', 'Initial state loaded',
             'Workspace initialized from Enclivia concept note and MVP specification',
             true, NOW())
        """
    )

    # ── Recommendations ──────────────────────────────────────────────────
    await execute(
        """
        INSERT INTO recommendations (id, action, rationale, uncertainty, relevance, status, created_at)
        VALUES
            (gen_random_uuid(),
             'Start with the founder strategic workspace as proving surface',
             'Matches the lower-risk constraint, is a repeated-use workflow you already do, and validates all four thesis pillars (context, state, coordination, recommendation).',
             'Unclear whether a single user''s workflow generates enough variety to stress-test state evolution.',
             'high', 'pending', NOW()),

            (gen_random_uuid(),
             'Define the minimum Mojo schema before building UI',
             'State schema drives everything: what gets stored, what gets reviewed, what informs recommendations. Getting this wrong early compounds.',
             'No user testing data yet on what categories feel natural vs. forced.',
             'high', 'pending', NOW()),

            (gen_random_uuid(),
             'Separate prototype scope from MVP scope explicitly',
             'The concept note emphasizes ''not building a full platform from day one.'' A clear boundary prevents scope creep and keeps the mandate concrete.',
             'Where exactly to draw the line — especially around recommendation sophistication.',
             'medium', 'pending', NOW())
        """
    )
