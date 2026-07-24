import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

taskbar_html = """
      {/* Bottom Taskbar */}
      <div className={`absolute bottom-0 left-0 right-0 h-14 z-[90] flex items-center justify-between px-4 bg-black/40 backdrop-blur-3xl border-t border-white/10`}>
        <div className="flex items-center gap-4 h-full flex-1 justify-center relative left-12">
            <div 
            className={`h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${isMenuOpen ? 'bg-white/20' : 'hover:bg-white/10'}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
            <LayoutGrid size={24} className="text-white" strokeWidth={1.5} />
            </div>
            
            <div className="w-px h-6 bg-white/20 mx-2"></div>
            
            {APP_REGISTRY.map(app => {
            const isOpen = windows.some(w => w.id === app.id);
            const isActive = activeWindowId === app.id && isOpen && !windows.find(w => w.id === app.id)?.isMinimized;
            return (
                <div
                key={`taskbar-${app.id}`}
                onClick={() => toggleApp(app.id)}
                className={`h-10 w-12 flex flex-col items-center justify-center relative cursor-pointer rounded-xl transition-all ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}
                >
                <div className={`transition-transform duration-200 ${isActive ? 'scale-90' : 'scale-100'} [&>svg]:w-6 [&>svg]:h-6 [&>svg]:stroke-[1px] text-gray-200 hover:text-white`}>
                    {app.icon}
                </div>
                {isOpen && (
                    <div className={`absolute bottom-1 w-2 h-1 rounded-full transition-colors ${isActive ? 'bg-blue-400' : 'bg-gray-400'}`}></div>
                )}
                </div>
            );
            })}
        </div>
        <div className="flex items-center gap-4 text-white text-sm font-light">
           <div className="flex items-center gap-3">
              <Wifi size={16} strokeWidth={2}/>
              <Battery size={16} strokeWidth={2}/>
           </div>
           <div className="text-right leading-tight">
             <div>{timeString}</div>
             <div className="text-xs text-gray-400">{displayDate.toLocaleDateString('vi-VN')}</div>
           </div>
        </div>
      </div>
"""

content = re.sub(r'\{\/\* Bottom Taskbar \*\/\}.*?<\/div>\n      \n      \{\/\* App Menu \*\/\}', taskbar_html + '\n      {/* App Menu */}', content, flags=re.DOTALL)


with open('app/page.tsx', 'w') as f:
    f.write(content)

