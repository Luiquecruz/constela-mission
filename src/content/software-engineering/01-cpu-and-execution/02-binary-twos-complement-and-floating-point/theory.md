# Binary, Two's Complement and Floating Point

CPU registers and memory cells store only patterns of `0` and `1`, yet applications compute negative balances, timestamps, and fractional percentages. Every subtle numerical bug in production—from wrapping counters to missing pennies in billing ledgers—traces directly back to how fixed-width hardware encodes integers and approximations of real numbers.

You need: CPU Boot, Registers and the Clock.

## Fixed-width binary and two's complement

An $N$-bit register holds $2^N$ distinct bit patterns. For unsigned integers, those patterns map cleanly to `0` through `2^N - 1`. Representing negative integers introduces a design requirement: addition and subtraction circuits inside the ALU should work uniformly without separate sign-handling hardware.

**Two's complement** solves this by assigning the most significant bit a negative weight of $-2^{N-1}$ while keeping positive weights $2^{N-2}, \dots, 2^0$ for the remaining bits. To negate any value, invert every bit and add `1`. Because `0` uses one pattern (`0000...0`), the remaining patterns split unevenly:

- **Minimum signed value**: `-2^(N-1)` (in 8 bits, `-128`; in 32 bits, `-2,147,483,648`)
- **Maximum signed value**: `2^(N-1) - 1` (in 8 bits, `127`; in 32 bits, `2,147,483,647`)

That asymmetry creates a notorious edge case: negating `-2^(N-1)` produces `-2^(N-1)` again because `+2^(N-1)` does not fit in $N$ bits.

When signed arithmetic exceeds `2^(N-1) - 1` or drops below `-2^(N-1)`, fixed-width hardware wraps modularly modulo `2^N`. Adding two large positive 8-bit numbers (`120 + 20`) yields bit pattern `10001100`, which decodes as `-116`. Signed overflow occurs whenever two numbers of the same sign produce a result of the opposite sign.

## IEEE-754 binary64 floating point

Continuous values cannot fit sequentially into fixed integers, so processors implement **IEEE-754 `binary64`** (64-bit double-precision floating point) inside floating-point units. A 64-bit float partitions its bits into three fields:

1. **Sign bit (1 bit)**: `0` for positive, `1` for negative.
2. **Exponent (11 bits)**: stores a biased power of 2, allowing values to scale across roughly $\pm 10^{308}$.
3. **Mantissa / significand (52 explicit bits)**: stores the fractional digits after an implicit leading `1.` in normalized binary scientific notation, giving **53 bits of effective precision**.

Two consequences govern production systems. First, once an integer exceeds **$2^{53}$ (`9,007,199,254,740,992`)**, the spacing between adjacent representable floats jumps from `1` to `2`. Past `2^53 - 1` (`9,007,199,254,740,991`), odd integers cannot be represented, so `2^53 + 1` rounds silently down to `2^53`.

Second, binary fractions can only express exact sums of negative powers of `2` (`1/2`, `1/4`, `1/8`). Just as `1/3` repeats forever in base 10 (`0.333...`), simple base-10 fractions like `0.1` (`1/10`) and `0.2` (`1/5`) repeat infinitely in base 2. Hardware rounds both to the nearest 53-bit binary approximation, so summing `0.1 + 0.2` produces `0.30000000000000004` rather than `0.3`.

## Integer minor units for finance and telemetry

Because binary floats approximate base-10 decimals and lose unit precision past `2^53`, financial ledgers, billing engines, and high-precision telemetry pipelines store quantities as **integer minor units**—cents, microdollars, or nanoseconds—instead of fractional currency units. Adding `10` cents and `20` cents yields `30` cents with zero representation error, and conversion to human display formatting happens only at the presentation boundary.

## What breaks in production

Unchecked signed integer wraparound turns growing sequence IDs, byte offsets, or rate-limiter budgets negative overnight, bypassing `> 0` invariant checks or triggering array index crashes. Similarly, in fixed-width wrapping arithmetic, negating `-2^(N-1)` silently returns `-2^(N-1)` again, whereas checked signed runtimes throw an overflow exception when taking the absolute value of the minimum signed integer. In distributed APIs, passing 64-bit database IDs through a `binary64` parser loses unit precision above `9,007,199,254,740,991` (`2^53 - 1`), rounding adjacent identifiers onto the same value and routing requests to the wrong tenant or record. In billing pipelines, accumulating currency as binary floats leaks fractional rounding drift across millions of micro-transactions, causing end-of-day reconciliation jobs to fail audit checks.

## Common mistakes

- **Assuming fixed-width negation or absolute value always succeeds with a positive result.** On two's complement minimum values like `-2,147,483,648`, fixed-width wrapping negation returns the same negative value and checked absolute-value routines fail with an overflow error because `+2^(N-1)` exceeds `2^(N-1) - 1`.
- **Storing currency or exact quantities in binary floats.** Summing `0.1 + 0.2` in `binary64` accumulates base-2 rounding error that breaks equality comparisons and financial audits.
- **Decoding 64-bit integer IDs as `binary64` numbers.** Beyond `9,007,199,254,740,991`, `binary64` can no longer represent every consecutive integer uniquely (even multiples such as `2^53` stay exact while odd neighbors round), silently merging adjacent identifiers into duplicates.

## In practice

Store monetary values in integer minor units (such as cents or microdollars) or dedicated base-10 decimal types, and assert explicit bit-width bounds wherever values cross serialization boundaries. When transmitting 64-bit integer keys over JSON or to clients that represent numbers in `binary64`, serialize those keys as strings so every bit survives intact.

## Check yourself

1. Why does an $N$-bit two's complement integer represent one more negative number than positive number?
2. Why does `0.1 + 0.2 === 0.3` evaluate to false in IEEE-754 `binary64` arithmetic?
3. What happens when a JSON parser decodes a 64-bit integer ID greater than `9,007,199,254,740,991` into a `binary64` number?
