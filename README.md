<!--lint disable awesome-git-repo-age-->
# Awesome Rattle [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

![Awesome Rattle — Anthropic Rattle programming language and AnTT Cartesian cubical proof assistant](assets/hero-banner.jpg)

> A curated list of resources, examples, tools, and research for Anthropic's Rattle programming language, the AnTT cubical proof assistant, and end-to-end formal verification down to x86-64 Linux machine code.

*Note: Anthropic's Rattle (released December 17, 2026 under Apache-2.0) is an unmaintained, unaudited research preview and is not intended for production use. Unrelated to Trail of Bits' `crytic/rattle` EVM static analyzer, the `comprna/RATTLE` bioinformatics tool, or CRAN's `rattle` R data-mining GUI.*

## Contents

- [Official Resources](#official-resources)
- [Core Components](#core-components)
- [Official Demos and Examples](#official-demos-and-examples)
- [AI and Agent Integration](#ai-and-agent-integration)
- [Articles and Discussions](#articles-and-discussions)
- [Theoretical Foundations](#theoretical-foundations)

## Official Resources

- [anthropics/rattle](https://github.com/anthropics/rattle) - Official monorepo containing the self-hosted compiler, standard library, cubical proof assistant, and formal x86-64 processor model.
- [Language Guide](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md) - Onboarding manual covering ownership semantics, `requires`/`ensures` contracts, and Bazel crate layout.
- [Language Reference](https://github.com/anthropics/rattle/blob/main/rattle/docs/REFERENCE.md) - Technical specification of syntax rules, macros, borrow checking, and proof-block integration.
- [Threat Model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md) - Soundness boundary specification covering verification guarantees, trusted computing base assumptions, and FFI axiom logs.
- [Soundness and TCB Details](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL_DETAILS.md) - Extended breakdown of trusted components, build-machine assumptions, and unverified runtime failure modes.
- [AnTT Primer](https://github.com/anthropics/rattle/blob/main/antt/docs/primer.md) - Practical manual on Agda-like proof terms, interactive holes, and CLI verification commands for humans and coding agents.
- [Cubical Type Theory Sources](https://github.com/anthropics/rattle/blob/main/antt/docs/sources.md) - Literature map linking the proof kernel and controlled-unfolding elaborator to foundational academic papers.
- [Related Work Bibliography](https://github.com/anthropics/rattle/blob/main/rattle/RELATED_WORK.md) - Official academic lineage mapping compiler architecture, separation logic, and weak-memory verification influences.

## Core Components

- [Self-Hosted Compiler](https://github.com/anthropics/rattle/tree/main/rattle/compiler) - MIR lowering pipeline and verified O3 optimizing backend targeting x86-64 Linux ELF binaries.
- [Verified Standard Library](https://github.com/anthropics/rattle/tree/main/rattle/library) - Core, alloc, and std crates providing zero-bounds-check collections backed by caller proof obligations.
- [MIR Program Logic](https://github.com/anthropics/rattle/tree/main/rattle/logic) - Formal mid-level intermediate representation semantics connecting surface contracts to backend machine-code proofs.
- [AnTT Proof Assistant](https://github.com/anthropics/rattle/tree/main/antt) - Parallel, opaque-by-default Cartesian cubical dependent type theory checker written in Rust with a minimal rechecking kernel.
- [Formal x86-64 and Linux Model](https://github.com/anthropics/rattle/tree/main/x86-model) - Executable operational semantics of x86-64-v3 processors and user-space processes written in Lean and AnTT.
- [ISA Coverage Inventory](https://github.com/anthropics/rattle/blob/main/x86-model/x86/docs/COVERAGE.md) - Catalog comparing modeled processor instructions and system features against Intel and AMD architecture manuals.

## Official Demos and Examples

- [Zero-Bounds-Check Vector](https://github.com/anthropics/rattle/blob/main/rattle/tests/programs/vec/vec/src/lib.rt) - Canonical `.rt` implementation demonstrating total indexing with compile-time caller bounds proofs.
- [Verified zlib](https://github.com/anthropics/rattle/tree/main/rattle/examples/zlib) - End-to-end proven RFC 1950/1951 compressor and decompressor featuring inline AVX-512 assembly.
- [Verified Ray Tracer](https://github.com/anthropics/rattle/tree/main/rattle/examples/ray_tracer) - Multi-threaded, SIMD-accelerated BVH renderer proven from the continuous rendering equation down to native machine code.
- [Verified Expression Compiler](https://github.com/anthropics/rattle/tree/main/rattle/examples/exprc) - Compact translator emitting x86-64 Linux ELF binaries proven equivalent to its reference interpreter.
- [Mathlib and GRH Translation](https://github.com/anthropics/rattle/tree/main/antt/mathlib) - Large-scale benchmark checking 230,940 Lean theorems and a 1.4 GB Generalized Riemann Hypothesis proof natively in AnTT.
- [Processor Workload Suite](https://github.com/anthropics/rattle/tree/main/x86-model/x86-examples) - Integration benchmarks booting Linux 7.0 and running GCC, OpenJDK, CPython, nginx, Lean, and Doom on formal semantics.

## AI and Agent Integration

- [Official Agent Skills](https://github.com/anthropics/rattle/tree/main/skills) - Bundled `SKILL.md` workflows teaching AI coding assistants how to author specifications, loop invariants, and cubical proofs.
- [Contract Authoring Skill](https://github.com/anthropics/rattle/blob/main/skills/rattle/SKILL.md) - Procedural workflow guiding coding agents through Rattle crate layouts, preconditions, postconditions, and proof loops.
- [Proof Checking Skill](https://github.com/anthropics/rattle/blob/main/skills/antt/SKILL.md) - Syntax tables, project configuration, and CLI diagnosis steps for autonomous AnTT proof generation.
- [AGENTS.md](https://github.com/anthropics/rattle/blob/main/AGENTS.md) - Root multi-agent configuration routing autonomous coding assistants to modular verification workflows.
- [CLAUDE.md](https://github.com/anthropics/rattle/blob/main/CLAUDE.md) - Lightweight repository bridge pointing Claude Code sessions to the shared agent instructions.
- [Editor Syntax Grammars](https://github.com/anthropics/rattle/tree/main/antt/editors) - Official highlighting and editor integration files accompanying the built-in `antt-lsp` language server.
- [Nix Builds and Bounded Bootstrap Patch](https://github.com/anthropics/rattle/pull/116) - Community pull request adding reproducible Nix expressions and bounded parallelism for compiler bootstrapping.
- [rattle-guard](https://github.com/Krshs90/rattle-guard) - Zero-dependency Rust CLI, MCP server, Claude Code plugin, and VS Code extension that flags weak Rattle contracts and unproved builds and prints wrong answers a contract would accept without replacing AnTT.

## Articles and Discussions

- [Three Bugs in Anthropic's Verified Parser](https://modulovalue.com/blog/bugs-in-a-verified-parser/) - Independent audit by Modestas Valauskas uncovering grammar-specification defects and illustrating spec-versus-intent limits.
- [Architecture, Threat Model, and Benchmarks](https://agentspulse.github.io/tutorials/anthropic-rattle/) - Deep dive analyzing the MIR-to-ELF verification chain, trusted computing base findings, and small-input decompression regressions.
- [Don't Read the Code, Prove It](https://vanja.io/anthropic-rattle/) - Empirical evaluation by Vanja Petreski testing three Claude models across seven verification challenges in an automated proof loop.
- [What Is Rattle?](https://claudefolio.com/blog/what-is-rattle-anthropic-rust-like-language) - Technical walkthrough of Polonius-style borrow checking, `Vec::at` preconditions, and incremental compilation targets.
- [Hacker News Launch Thread](https://news.ycombinator.com/item?id=50953345) - Primary release discussion submitted by co-creator Sujay Jayakar covering bootstrap requirements, proof ergonomics, and verification trade-offs.
- [Verified Parser Bugs Discussion](https://news.ycombinator.com/item?id=50958822) - Community analysis of grammar-specification flaws where formal proofs hold while author intent diverges.

## Theoretical Foundations

- [Aeneas](https://github.com/AeneasVerif/aeneas) - Functional Rust-to-theorem-prover translation toolchain used to formally verify the minimal `antt-core` kernel.
- [Lean 4](https://github.com/leanprover/lean4) - Interactive theorem prover hosting the dual formal x86-64 model and verified reference kernel proofs.
- [Verus](https://github.com/verus-lang/verus) - Deductive verification framework for low-level Rust systems code powered by automated Z3 SMT solving.
- [cooltt](https://github.com/RedPRL/cooltt) - Experimental proof assistant implementing Cartesian cubical type theory with controlled definition unfolding.
- [cctt](https://github.com/AndrasKovacs/cctt) - High-performance Cartesian cubical evaluator informing fast normalization and elaboration techniques.
- [Iris](https://iris-project.org) - Higher-order concurrent separation logic framework underlying the MIR program verification logic.
- [RustBelt](https://plv.mpi-sws.org/rustbelt/) - Separation-logic soundness proofs for ownership, lifetimes, and borrowing semantics.
- [RefinedRust](https://plv.mpi-sws.org/refinedrust/) - Refinement type system built on separation logic influencing ghost-state tracking on mutable references.
- [MiniRust](https://github.com/minirust/minirust) - Operational specification of a Rust-like mid-level intermediate representation informing MIR semantics.
- [CompCert](https://compcert.org) - Formally verified optimizing C compiler inspiring backend simulation proofs and memory relations.
- [lean-zip](https://github.com/kim-em/lean-zip) - Formally verified DEFLATE implementation in Lean serving as the baseline for the verified zlib showcase.
- [grh-lean](https://github.com/lsernau/grh-lean) - Refactored Lean formalization of the Generalized Riemann Hypothesis re-checked inside `antt/mathlib`.
- [Cartesian Cubical Type Theory](https://github.com/dlicata335/cart-cube/blob/master/cart-cube.pdf) - Foundational paper by Angiuli et al. establishing the syntax and semantics behind AnTT.

## Contributing

Contributions welcome! Read the [contribution guidelines](CONTRIBUTING.md) first.
