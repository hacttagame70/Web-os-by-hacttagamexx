import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Let's add a bottom taskbar so it looks complete.
# Wait, let me add it. The start menu logic is already there in toggleApp.
taskbar_html = """
      {/* Top Bar (already there likely) */}
      
      {/* Bottom Taskbar */}
      <div className={`absolute bottom-0 left-0 right-0 h-12 z-[90] flex items-center px-4 gap-2 ${glassClassesMenu}`}>
        <div 
          className={`h-9 w-9 rounded-md flex items-center justify-center cursor-pointer transition-colors ${isMenuOpen ? 'bg-white/20' : 'hover:bg-white/10'}`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <LayoutGrid size={20} className="text-white" />
        </div>
        
        <div className="w-px h-6 bg-white/10 mx-2"></div>
        
        {APP_REGISTRY.map(app => {
          const isOpen = windows.some(w => w.id === app.id);
          const isActive = activeWindowId === app.id && isOpen && !windows.find(w => w.id === app.id)?.isMinimized;
          return (
            <div
              key={`taskbar-${app.id}`}
              onClick={() => toggleApp(app.id)}
              className={`h-9 w-12 flex flex-col items-center justify-center relative cursor-pointer rounded-md transition-colors ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}
            >
              <div className={`transition-transform duration-200 ${isActive ? 'scale-90' : 'scale-100'} [&>svg]:w-5 [&>svg]:h-5 [&>svg]:stroke-[1.5px] text-white`}>
                {app.icon}
              </div>
              {isOpen && (
                <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-[3px] rounded-t-full transition-colors ${isActive ? 'bg-blue-400' : 'bg-gray-400'}`}></div>
              )}
            </div>
          );
        })}
      </div>
"""

content = content.replace(
    "{/* App Menu */}",
    taskbar_html + "\n      {/* App Menu */}"
)

# And remove the dock (bottom left) entirely
content = re.sub(r'\{\/\* Dock \(Bottom Left\) \*\/\}.*?(?=\{\/\* App Menu \*\/\})', '', content, flags=re.DOTALL)

with open('app/page.tsx', 'w') as f:
    f.write(content)

