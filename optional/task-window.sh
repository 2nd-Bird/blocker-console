#!/usr/bin/env bash
# Optional helper for the embedded terminal (see ttyd.service.example).
# Opens or switches to a tmux window for a project, launching your coding-agent
# CLI in that project's directory. One window per project.
#
# Usage: task-window.sh <project-dir> [window-name] [agent-command]
#   task-window.sh ../checkout-flow
#   task-window.sh ../mobile-app "Mobile App" codex

set -euo pipefail

PROJECT_DIR="${1:?usage: task-window.sh <project-dir> [window-name] [agent-command]}"
WINDOW_NAME="${2:-$(basename "$PROJECT_DIR")}"
AGENT_CMD="${3:-${BLOCKER_CONSOLE_AGENT:-claude}}"
SESSION="work"

if ! tmux has-session -t "$SESSION" 2>/dev/null; then
  tmux new-session -d -s "$SESSION" -n "$WINDOW_NAME" -c "$PROJECT_DIR" "$AGENT_CMD"
  exit 0
fi

if tmux list-windows -t "$SESSION" -F '#{window_name}' | grep -qx "$WINDOW_NAME"; then
  tmux select-window -t "$SESSION:$WINDOW_NAME"
else
  tmux new-window -t "$SESSION" -n "$WINDOW_NAME" -c "$PROJECT_DIR" "$AGENT_CMD"
fi
