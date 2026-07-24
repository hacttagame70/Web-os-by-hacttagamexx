import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# I also need to add the sidebar button back
sidebar_btn = """        <button onClick={() => navigateTo('/system')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/system') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Settings size={16} strokeWidth={1.5} /> System
        </button>"""

content = content.replace(
    """<button onClick={() => navigateTo('/Mục yêu thích')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/Mục yêu thích') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Home size={16} strokeWidth={1.5} /> Mục yêu thích
        </button>""",
    """<button onClick={() => navigateTo('/Mục yêu thích')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/Mục yêu thích') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Home size={16} strokeWidth={1.5} /> Mục yêu thích
        </button>
""" + sidebar_btn
)

with open('app/page.tsx', 'w') as f:
    f.write(content)

