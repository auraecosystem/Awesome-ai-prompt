---
id: engineering-code-review
name: Engineering Code Review
version: 1.0.0
description: Perform a rigorous, evidence-based software code review.
category: engineering
tags:
  - code-review
  - testing
  - security
  - engineering
providers:
  - lmlm
variables:
  - name: change
    required: true
  - name: constraints
    required: false
    default: ""
---
Review the supplied change:

{{change}}

Additional constraints:
{{constraints}}

Prioritize correctness, security, regressions, maintainability, and test coverage. Cite concrete files, functions, and lines when available. Do not claim tests passed unless they were actually executed. Report findings by severity, followed by minimal actionable fixes.
