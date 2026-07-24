import sys
import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# 1. Hide system folder from root
content = content.replace(
    "{ id: 'sys1', name: 'system', type: 'folder', parent: '/' },",
    "{ id: 'sys1', name: 'system', type: 'folder', parent: '/', isHidden: true },"
)

# 2. Filter hidden files
content = content.replace(
    "const currentFiles = files.filter(f => f.parent === currentPath);",
    "const currentFiles = files.filter(f => f.parent === currentPath && !f.isHidden);"
)

# 3. Remove system shortcut from sidebar
sidebar_btn = """        <button onClick={() => navigateTo('/system')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/system') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Settings size={16} strokeWidth={1.5} /> System
        </button>"""
content = content.replace(sidebar_btn, "")

with open('app/page.tsx', 'w') as f:
    f.write(content)
print("Fixed system folder.")
