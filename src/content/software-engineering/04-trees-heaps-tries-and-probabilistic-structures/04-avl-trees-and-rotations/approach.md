1. Define an internal node storing `key`, `height`, `left`, and `right` with helper functions `heightOf`, `updateHeight`, `balanceOf`, `rotateLeft`, and `rotateRight`.
2. Implement recursive `insertNode` collecting performed `'left'` / `'right'` rotation names on the unwind pass and returning `{ node, inserted }`.
3. Add `contains`, `inOrder`, `height`, `size`, and `isBalanced` verifying every node's balance factor.
