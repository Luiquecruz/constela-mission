@test("runs independent instructions with zero stalls")
def _():
    independent = [
        {"kind": "ALU", "dst": "R0", "sources": []},
        {"kind": "ALU", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": []},
        {"kind": "ALU", "dst": "R3", "sources": []},
    ]
    assert mod.schedule_pipeline(independent, False) == {"total_cycles": 7, "stalls": 0, "cpi": 1.75}
    assert mod.schedule_pipeline(independent, True) == {"total_cycles": 7, "stalls": 0, "cpi": 1.75}


# beginner mistake: ignoring RAW dependencies and assuming instructions always issue one per cycle
@test("inserts data hazard stalls when forwarding is disabled")
def _():
    distance_one = [
        {"kind": "ALU", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
    ]
    assert mod.schedule_pipeline(distance_one, False) == {"total_cycles": 7, "stalls": 2, "cpi": 3.5}

    distance_two = [
        {"kind": "ALU", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R3", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
    ]
    d2 = mod.schedule_pipeline(distance_two, False)
    assert d2["total_cycles"] == 7
    assert d2["stalls"] == 1
    assert d2["cpi"] == approx(7 / 3)

    chain = [
        {"kind": "ALU", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
        {"kind": "ALU", "dst": "R3", "sources": ["R2"]},
    ]
    chained = mod.schedule_pipeline(chain, False)
    assert chained["total_cycles"] == 10
    assert chained["stalls"] == 4


@test("eliminates arithmetic hazard stalls when forwarding is enabled")
def _():
    chain = [
        {"kind": "ALU", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
        {"kind": "ALU", "dst": "R3", "sources": ["R2", "R1"]},
        {"kind": "ALU", "dst": "R3", "sources": ["R3", "R0"]},
    ]
    result = mod.schedule_pipeline(chain, True)
    assert result["total_cycles"] == 7
    assert result["stalls"] == 0
    assert result["cpi"] == approx(1.75)


@test("keeps a single load-use stall even with forwarding enabled")
def _():
    immediate_use = [
        {"kind": "LOAD", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
    ]
    assert mod.schedule_pipeline(immediate_use, True) == {"total_cycles": 6, "stalls": 1, "cpi": 3.0}

    reordered = [
        {"kind": "LOAD", "dst": "R1", "sources": []},
        {"kind": "ALU", "dst": "R3", "sources": []},
        {"kind": "ALU", "dst": "R2", "sources": ["R1"]},
    ]
    assert mod.schedule_pipeline(reordered, True) == {"total_cycles": 6, "stalls": 0, "cpi": 2.0}


@test("handles empty instruction streams cleanly")
def _():
    assert mod.schedule_pipeline([], False) == {"total_cycles": 0, "stalls": 0, "cpi": 0.0}
    assert mod.schedule_pipeline([], True) == {"total_cycles": 0, "stalls": 0, "cpi": 0.0}
