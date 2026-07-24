import sys

with open('app/layout.tsx', 'r') as f:
    content = f.read()

# let's just make sure there is no random Html import.
