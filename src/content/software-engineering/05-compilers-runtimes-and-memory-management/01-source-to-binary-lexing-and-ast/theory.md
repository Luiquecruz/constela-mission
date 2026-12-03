# From Source Code to Binary: Lexing, AST, and Semantics

CPU hardware only decodes raw binary opcodes from instruction cache, yet engineers write high-level expressions, branches, and typed functions. A compiler front-end bridges that gap through three sequential stages—**lexical analysis**, **parsing into an Abstract Syntax Tree (AST)**, and **semantic validation**—before any code optimization or machine code emission begins.

You need: The Fetch-Decode-Execute-Writeback Cycle and Contiguous Stacks for Parsers and Undo Logs.

## Stage 1: Lexical Analysis (Scanning Characters into Tokens)

Source files arrive as a flat stream of UTF-8 characters (`l`, `e`, `t`, ` `, `x`, ` `, `=`, ` `, `1`, `0`, `;`). Passing raw character arrays straight to grammar rules would drown every parser rule in whitespace, comments, and multi-digit string slicing. The **lexer** (or **scanner**) consumes characters linearly in $O(N)$ time using finite automata and maximal-munch rules to emit a dense sequence of typed **tokens**:

- Keywords (`if`, `return`), identifiers (`totalPrice`), literals (`42`, `"ok"`), operators (`+`, `==`), and punctuation (`(`, `)`).
- Source spans (`line`, `column`, byte offset) attached to every token so downstream error messages point directly at offending source characters.
- Comments and insignificant whitespace discarded early before syntax analysis begins.

Invalid characters, unterminated string quotes, or malformed numeric literals fail immediately during scanning as lexical syntax errors.

## Stage 2: Syntax Analysis (Tokens to Parse Trees and ASTs)

A flat token stream carries zero operator precedence or nesting structure: `a + b * c` appears merely as five adjacent tokens. The **parser** consumes tokens against a formal context-free grammar using stack-driven shift-reduce or recursive-descent state machines:

- **Concrete Syntax Tree (CST):** Preserves every punctuation token such as semicolons, parentheses, and delimiters, useful for lossless code formatters and refactoring tools.
- **Abstract Syntax Tree (AST):** Strips syntactic sugar and wraps precedence directly into parent-child tree nodes—placing `Mul(b, c)` cleanly beneath `Add(a, ...)` so evaluation order becomes unambiguous without keeping parenthesis tokens.

Recursive-descent parsers leverage the call stack naturally, while table-driven LR parsers push grammar states explicitly onto a contiguous array stack (`O(N)` deterministic parsing on unambiguous grammars).

## Stage 3: Semantic Analysis and Lowering

A syntactically valid AST can still be meaningless: dividing a string by a boolean, reading an undeclared variable, returning from outside a function, or omitting a `break` outside a loop all pass parsing cleanly. **Semantic analysis** traverses the AST across scoped symbol tables to resolve names, enforce type compatibility, verify definite assignment, and annotate nodes with inferred types and memory widths.

Only after semantic passes validate every invariant does the compiler lower the annotated AST into an architecture-neutral Intermediate Representation (IR), schedule registers, and emit native machine bytes or portable runtime bytecode. Keeping lexing, parsing, and semantics cleanly layered allows tooling such as linters and language servers to inspect partial ASTs rapidly without paying full backend code-generation costs on every keystroke.

## What breaks in production

Monolithic compilers or configuration DSL evaluators that interleave regex parsing, type coercion, and live execution in one coupled pass crash on subtly malformed customer scripts or leak unbounded recursion frames on deeply nested expressions. Treating syntax parsing separately from semantic validation ensures deterministic bounds, clear line-column diagnostics, and safe upfront rejection before execution resources are allocated.

## Common mistakes

- Confusing lexical tokenization with syntactic tree construction, trying to parse nested expressions or balanced scopes using regular expressions alone instead of a stack-based parser.
- Keeping redundant CST punctuation inside optimization passes instead of lowering into a concise AST before semantic checks and code generation.
- Allowing deeply nested untrusted expressions (`((((...))))`) to recurse unboundedly during parsing without an explicit recursion depth cap, triggering fatal stack overflow inside the compiler or query planner itself.

## In practice

Treat compiler design patterns as a core toolkit even outside language teams: SQL engines, policy evaluators, template renderers, and search query builders all benefit from separating a linear lexer, a depth-bounded AST parser, and an explicit semantic pass checking allowed operators and types before running user queries against production databases.

## Check yourself

1. Why can a finite-state lexer extract numeric literals and identifiers in one pass, yet fail to validate balanced parentheses across arbitrary nesting depths?
2. How does an AST represent `2 + 3 * 4` so precedence stays unambiguous without retaining parenthesis tokens?
3. Name two defects that pass syntax parsing cleanly yet fail during semantic analysis.
