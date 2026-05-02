# Inkscape-MCP Roadmap

A short public roadmap for where the project is headed.

## Current focus

The current release candidate is focused on making the core workflow dependable and pleasant for real use:

- create SVG documents from scratch
- inspect and edit common SVG objects
- export SVG / PNG / PDF reliably
- improve trust through live preview and visible action feedback
- keep the tool surface small enough to stay understandable

## Near-term roadmap

These are the most likely next improvements after the first public release:

- better diagram/layout ergonomics
  - especially text placement, spacing, and z-order cleanup for dense outputs
- more guided workflows and examples
  - make the project easier to use for common creative tasks
- stronger cross-platform validation
  - especially around install/setup and Inkscape-backed behavior
- careful import/export depth where reliability justifies it

## Longer-term possibilities

These are interesting directions, but only if they can be added without bloating the project:

- structural editing helpers
- richer import/export workflows
- safer tracing improvements where runtime support is real
- more advanced vector operations if real usage clearly demands them

## Product rule

The project should stay focused on a clear promise:

- useful for agents
- understandable for humans
- honest about limitations
- narrower and more trustworthy than a giant wrapper around all of Inkscape
