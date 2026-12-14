# Rosterly | Approach note

The planning unit is one employee working for one brand on one date. A brand can have several processes with different calendars. A trained employee can handle several compatible processes together, but cannot fill two brands at once. This makes coverage measurable even when one person owns every process.

The scheduler first applies mandatory days off, approved leave and valid manual assignments. It searches shared assignments for the smallest staffing shortfall, then favors preferred days off. A second pass checks each open process separately. Search is bounded, so the manager always sees unresolved requirements and can try another allocation.

For example, Aarav Mehta's December 8 leave creates two gaps at Bloom & Co. Assigning a reserve trained for both processes closes both. If a reserve knows only one process, the second gap remains visible and blocks approval.

The browser application uses the same JavaScript scheduler in standalone and shared modes. Standalone changes stay in browser storage. The optional Node server stores a versioned workspace in SQLite and rejects stale writes. Monthly schedules are derived from saved rules and overrides, so managers can repair one date while preserving prior decisions.
