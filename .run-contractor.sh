#!/bin/bash
source ~/.resto-env 2>/dev/null || source ~/.bashrc
echo "Waiting for claude CLI to be available..."
for i in $(seq 1 60); do command -v claude >/dev/null 2>&1 && break; echo "Attempt $i/60: claude not found, waiting 5s..."; sleep 5; done
if ! command -v claude >/dev/null 2>&1; then echo "BLOCKED: claude CLI not available after 5 minutes (cloud-init may have failed)" > /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.blocked; exit 1; fi
cd /home/azureuser/contractors/c7c3ac32
claude -p "Read CLAUDE.md for your full assignment. Follow the workflow exactly: understand the codebase, implement the story "Build Scheduling UI", write tests if applicable, commit, push, create a PR, then write completion summary to /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.done (first line = PR URL). If blocked, write to /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.blocked." --dangerously-skip-permissions --model claude-sonnet-4-20250514 2>&1 | tee /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.log; CLAUDE_EXIT=${PIPESTATUS[0]}
if [ "$CLAUDE_EXIT" -eq 0 ]; then echo CONTRACTOR_DONE > /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.done; else echo "BLOCKED: claude exited with code $CLAUDE_EXIT" > /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.blocked; tail -20 /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.log >> /home/azureuser/nudges/c7c3ac32-87f8-4d87-8a54-3810b8a90148.blocked; fi
