# Awesome Rattle [![Awesome](https://awesome.re)](https://awesome.re)

> A curated list of resources, examples, tools, and research for [Rattle](https://github.com/anthropics/rattle), Anthropic's Rust-like, dependently-typed systems programming language with end-to-end formal verification.

*Note: Rattle is currently an unmaintained research preview and is not security audited for production use.*

## Contents

- [Official Resources](#official-resources)
- [Core Components](#core-components)
- [Official Demos & Examples](#official-demos--examples)
- [AI & Agent Integration](#ai--agent-integration)
- [Articles & Deep Dives](#articles--deep-dives)
- [Theoretical Foundations](#theoretical-foundations)
- [Contributing](#contributing)

## Official Resources

- [anthropics/rattle](https://github.com/anthropics/rattle) - Official repository containing the Rattle compiler, AnTT proof assistant, and formal x86 model.
- [Rattle Language Guide](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md) - Documentation on Rattle's syntax, contracts, and verification workflow.
- [AnTT Primer](https://github.com) - Introduction to Anthropic's cubical dependent type theory and proof assistant.
- [Threat Model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md) - Overview of the trusted computing base, environmental assumptions, and known holes.

## Core Components

- **Rattle (`rattle/`)** - Self-hosted O3 compiler, MIR formal semantics, program logic, and standard library.
- **AnTT (`antt/`)** - Cubical type theory proof assistant used to write `requires`/`ensures` contracts and verify proof obligations.
- **Formal x86 Model (`x86-model/`)** - Executable operational semantics of x86-64 processors and Linux processes written in Lean and AnTT.

## Official Demos & Examples

- [Verified Expression Compiler](https://github.com) - End-to-end verified compiler from a small expression language to x86 Linux executables.
- [Verified zlib](https://github.com) - Formally verified decompressor with AVX-512 inline assembly proofs, outperforming `libdeflate` on large files.
- [Verified Ray Tracer](https://github.com) - Multi-threaded, SIMD ray tracer proven from rendering physics down to floating-point operations.
- [Mathlib & GRH in AnTT](https://github.com) - Over 230,000 Lean Mathlib theorems and a 1.4 GB proof of the Generalized Riemann Hypothesis checked in AnTT.
- [x86 Processor Examples](https://github.com) - Real-world software (Linux 7.0, GCC, OpenJDK, Python, nginx, Doom) booting and running on the formal x86 model.

## AI & Agent Integration

- [Rattle Agent Skills](https://github.com) - Official Agent Skills bundled in the repo to help LLMs write Rattle code and mechanize AnTT proofs.
- [CLAUDE.md](https://github.com) & [AGENTS.md](https://github.com) - Repository instructions and context designed for AI coding agents.

## Articles & Deep Dives

- [Anthropic Rattle: Architecture, Threat Model & Benchmarks](https://agentspulse.github.io/tutorials/anthropic-rattle/) - Technical breakdown of Rattle's MIR-to-x86 verification chain and differences from Rust.
- [Anthropic Rattle: Don't Read the Code, Prove It](https://vanja.io/anthropic-rattle/) - Hands-on experiment testing agent-driven AnTT proof loops.

## Theoretical Foundations

- [Iris](https://iris-project.org) & [RustBelt](https://mpi-sws.org) - Separation logic and semantic foundations for Rust's type system and ownership model.
- [RefinedRust](https://mpi-sws.org) - Foundational verification work influencing Rattle's program logic.
- [CompCert](https://compcert.org) - Formally verified C compiler inspiring Rattle's verified backend architecture.
- [Cartesian Cubical Type Theory](https://cambridge.org) - The type-theoretic basis for AnTT.

## Contributing

Contributions welcome! Read the [contribution guidelines](CONTRIBUTING.md) first.
