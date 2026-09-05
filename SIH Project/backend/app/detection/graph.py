"""Tier 2 — graph analytics over the vendor-MP-work network.

- vendor_concentration: a single vendor dominating an MP's sanctioned value
- collusion_communities: dense vendor-MP clusters (networkX modularity)
"""

from collections import defaultdict

from app.models import Work

MIN_VENDOR_WORKS = 5
MIN_VENDOR_SHARE = 0.12


def vendor_exclusivity(works: list[Work]) -> set[int]:
    """Flag works of vendors that execute almost all their works for ONE MP.

    A vendor whose entire book of business sits with a single MP is a strong
    shell-arrangement / collusion signal (in the seeded data this is only the
    planted 'Sharma Construction' ring).
    """
    vendor_mps: dict[int, set[int]] = defaultdict(set)
    vendor_count: dict[int, int] = defaultdict(int)
    for w in works:
        for e in w.expenditures:
            if e.vendor_id is None:
                continue
            vendor_mps[e.vendor_id].add(w.mp_id or -1)
            vendor_count[e.vendor_id] += 1

    flagged: set[int] = set()
    for vendor_id, mp_ids in vendor_mps.items():
        if vendor_count[vendor_id] >= MIN_VENDOR_WORKS and len(mp_ids) == 1:
            mp_id = next(iter(mp_ids))
            flagged.update(
                w.id
                for w in works
                if (w.mp_id or -1) == mp_id
                and any(e.vendor_id == vendor_id for e in w.expenditures)
            )
    return flagged


def vendor_concentration(works: list[Work]) -> dict[int, dict]:
    """Flag works whose vendor dominates a single MP's expenditure."""
    mp_total: dict[int, float] = defaultdict(float)
    mp_vendor: dict[tuple[int, int], dict] = defaultdict(lambda: {"count": 0, "value": 0.0})

    for w in works:
        mp_total[w.mp_id or -1] += w.sanction_amount
        for e in w.expenditures:
            if e.vendor_id:
                key = (w.mp_id or -1, e.vendor_id)
                mp_vendor[key]["count"] += 1
                mp_vendor[key]["value"] += e.amount

    flagged: dict[int, dict] = {}
    for (mp_id, vendor_id), stats in mp_vendor.items():
        total = mp_total.get(mp_id, 0) or 1.0
        share = stats["value"] / total
        if stats["count"] >= MIN_VENDOR_WORKS and share >= MIN_VENDOR_SHARE:
            for w in works:
                if (w.mp_id or -1) == mp_id and any(
                    e.vendor_id == vendor_id for e in w.expenditures
                ):
                    flagged[w.id] = {
                        "vendor_id": vendor_id,
                        "works": stats["count"],
                        "share": round(share * 100, 1),
                    }
    return flagged


def collusion_communities(works: list[Work]) -> set[int]:
    """Flag works of MPs embedded in dense vendor-MP communities (possible rings)."""
    import networkx as nx
    from networkx.algorithms.community import greedy_modularity_communities

    graph = nx.Graph()
    for w in works:
        for e in w.expenditures:
            if not e.vendor_id:
                continue
            mp_node = f"mp:{w.mp_id or -1}"
            vendor_node = f"v:{e.vendor_id}"
            if graph.has_edge(mp_node, vendor_node):
                graph[mp_node][vendor_node]["weight"] += 1
            else:
                graph.add_edge(mp_node, vendor_node, weight=1)

    flagged: set[int] = set()
    if len(graph.nodes) < 3:
        return flagged

    try:
        communities = greedy_modularity_communities(graph, weight="weight")
    except Exception:
        return flagged

    for community in communities:
        vendors = [n for n in community if n.startswith("v:")]
        mps = [n for n in community if n.startswith("mp:")]
        # Only small, tight rings (<= 8 nodes) with several vendors and MPs count;
        # the giant connected component (all vendors touching all MPs) is normal
        # market structure, not collusion.
        if len(vendors) >= 2 and len(mps) >= 2 and len(community) <= 8:
            vendor_ids = {int(n[2:]) for n in vendors}
            mp_ids = {int(n[3:]) for n in mps}
            flagged.update(
                w.id
                for w in works
                if (w.mp_id or -1) in mp_ids
                and any(e.vendor_id in vendor_ids for e in w.expenditures)
            )
    return flagged