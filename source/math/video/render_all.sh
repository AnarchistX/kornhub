#!/bin/bash
cd /home/claude/work/video
for v in v1 v2 v3 v4 v5 v6; do python3 render.py $v 2>&1 | grep -v "^ERRORS: \['Failed to load resource" ; done
ls -la out/*/*.mp4
