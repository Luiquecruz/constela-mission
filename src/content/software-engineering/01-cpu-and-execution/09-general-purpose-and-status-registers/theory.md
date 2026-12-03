# General-Purpose and Status Registers

On flag-based architectures such as x86-64 and AArch64—and in our register-machine model—conditional branches such as `if (balance < limit)` or `while (count != 0)` rely on a tiny group of one-bit hardware flags updated alongside arithmetic inside the CPU (whereas flagless designs such as RISC-V compare two registers directly in branch instructions like `BLT`). This lesson shows how general-purpose registers hold live working state and how the four core ALU status flags (`zero`, `negative`, `carry`, and `overflow`) drive signed and unsigned conditional branches without losing accuracy on wraparound.

You need: Binary, Two's Complement and Floating Point and The Fetch-Decode-Execute-Writeback Cycle.

## General-purpose registers and calling state

**General-purpose registers (`GPRs`)** are the fastest writable storage inside a core. Compilers keep loop counters, array pointers, intermediate arithmetic values, function arguments, and return values inside GPRs (`R0` through `R3` in our model; `RAX`–`R15` on x86-64 or `X0`–`X30` on AArch64) so hot computations execute at register speed rather than paying cache or DRAM latency.

When an 8-bit register holds a signed two's-complement integer, every bit pattern from `0x00` to `0xFF` represents a value in `-128..127`. Arithmetic wraps modulo `256`: `127 + 1` produces `-128` (`0x80`), and `-128 - 1` produces `127` (`0x7F`). Data-movement instructions such as `MOV` load or copy bit patterns into a destination register without altering the ALU status register.

## The four core ALU status flags

In our simulator, `ADD`, `SUB`, and `CMP` always update four fundamental bits inside a **status register** (modeled on `RFLAGS` in x86-64 and `NZCV` in AArch64). On real hardware, flag updates depend on the instruction: x86-64 `ADD` and `SUB` update `RFLAGS` implicitly, whereas AArch64 separates flag-preserving `ADD`/`SUB` from flag-setting `ADDS`/`SUBS`:

| Flag | Meaning in 8-bit arithmetic | Exact condition | Interpretation |
| --- | --- | --- | --- |
| `zero` (`Z`) | Result equals zero | `res == 0` | Used for `==` and `!=` checks |
| `negative` (`N`) | Sign bit (MSB) is `1` | `res < 0` | True when signed result is negative |
| `carry` (`C`) | Unsigned wraparound or borrow | `ADD`: `uA + uB > 255`; `SUB`: `uA < uB` | Tracks **unsigned** out-of-range |
| `overflow` (`V`) | Signed two's-complement wraparound | Same-sign `ADD` flips sign; opposite-sign `SUB` flips expected sign | Tracks **signed** out-of-range |

Notice the convention for `carry` on subtraction: architectures differ. x86 sets `CF = 1` when `uA < uB` (an unsigned borrow occurred), whereas ARM sets `C = 1` when `uA >= uB` (not-borrow). Our register machine uses the x86 unsigned-borrow rule (`carry = uA < uB`) so both `ADD` and `SUB` set `carry` when the unsigned 8-bit result falls outside `0..255`.

Crucially, `carry` and `overflow` are independent:
- `-1 + 2 = 1`: unsigned bytes `255 + 2 = 257` exceed `255` (`carry = true`), while the signed result `+1` fits cleanly (`overflow = false`).
- `100 + 50 = -106`: unsigned bytes `100 + 50 = 150` fit in `0..255` (`carry = false`), while two positive signed numbers wrapped negative (`overflow = true`).

## Non-destructive comparison and signed branches

To compare two values before branching without destroying either operand, processors provide **`CMP srcA, srcB`**, which performs `srcA - srcB` solely to update the four status flags and discards the numeric difference.

When testing signed less-than (`a < b`), a naive reader checks `flags.negative` (`a - b < 0`). That fails whenever the subtraction overflows 8-bit signed range:
- Suppose `a = -100` and `b = 50`. Clearly `-100 < 50`, yet `toSigned8(-100 - 50) = +106`, so `negative` is `false`! However, subtracting a positive number from a negative number wrapped positive, setting `overflow = true`.
- Conversely, if `a = 100` and `b = -50`, `toSigned8(100 - (-50)) = -106`, setting `negative = true` and `overflow = true`, even though `100` is not less than `-50`.

Because signed overflow flips the sign bit of the wrapped difference, the true mathematical sign of `a - b` is always **`negative !== overflow`**. That is why hardware `JLT` (`JL` on x86, `B.LT` on ARM) branches when `N != V`, while `JEQ` branches when `Z == true`.

## What breaks in production

Silent integer wraparound and naive sign checks break protocol parsers, rate limiters, and timer comparisons. When code compares two wrapping sequence numbers or counters using `a - b < 0` directly instead of proper signed/modular comparison, a value near the positive boundary compared against a negative or wrapped value overflows the subtraction, flipping the sign bit and inverting the branch—causing dropped packets, premature connection timeouts, or bypassed quota limits.

## Common mistakes

- **Checking `flags.negative` alone for signed less-than (`JLT`).** Whenever `a - b` overflows two's-complement bounds, `negative` flips to the wrong sign; `JLT` must test `flags.negative !== flags.overflow`.
- **Conflating `carry` with `overflow`.** `carry` detects unsigned boundary crossings (`> 255` on `ADD`, unsigned borrow on `SUB`), whereas `overflow` detects signed wraparound across `-128..127`.
- **Mutating registers on `CMP` or mutating flags on `MOV`.** `CMP` must update only status flags, and `MOV` must preserve all four status flags unchanged.

## In practice

When inspecting disassembly from a compiler, notice how signed comparisons (`int`) emit `CMP` followed by `JL` (`SF != OF` for strictly less-than) or `JGE` (`SF == OF` for greater-than-or-equal, including equal operands where `SF = OF = 0`), whereas unsigned comparisons (`uint` or array bounds checks) emit `CMP` followed by `JB`/`JAE` (checking `CF`). In the challenge, you will implement an 8-bit signed register machine with `MOV`, `ADD`, `SUB`, `CMP`, `JEQ`, `JLT`, and `HALT`.

## Check yourself

1. Give an example of two 8-bit values whose `ADD` sets `carry = true` while `overflow = false`.
2. Why does `CMP(-100, 50)` result in `negative = false` on an 8-bit ALU, and how does `JLT` still branch correctly?
3. What is the difference between `SUB R2, R0, R1` and `CMP R0, R1`?
