In the Left-Right case (`balance > 1 && key > node.Left!.Key`), rotate `node.Left` left first and then `node` right, adding `"left"` then `"right"` to `Rotations`.

---

Recalculate `UpdateHeight(demoted)` before `UpdateHeight(promoted)` inside every rotation helper.

---

Use `Assert.SequenceEqual` when asserting on `Rotations` and `InOrder()` in tests.
