import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Make system visible again
content = content.replace(
    "{ id: 'sys1', name: 'system', type: 'folder', parent: '/', isHidden: true },",
    "{ id: 'sys1', name: 'system', type: 'folder', parent: '/' },"
)

# Remove the isHidden filter
content = content.replace(
    "const currentFiles = files.filter(f => f.parent === currentPath && !f.isHidden);",
    "const currentFiles = files.filter(f => f.parent === currentPath);"
)

with open('app/page.tsx', 'w') as f:
    f.write(content)

