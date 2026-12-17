Seed `minorCollect()` from BOTH young `roots` (`gen < 2`) AND every live `rememberedSet` edge `fromId -> toId` (`from.gen === 2 && to.gen < 2`).

---

Never sweep `gen === 2` objects inside `minorCollect()`, even if they have no incoming roots; Gen 2 reclamation belongs exclusively to `majorCollect()`.

---

Whenever a survivor promotes to `gen = 2`, scan its outgoing edges to add any remaining `gen < 2` children to the remembered set and remove any incoming edges now targeting that newly Tenured object.
