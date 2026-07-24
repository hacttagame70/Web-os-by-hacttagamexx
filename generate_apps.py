import sys

new_components = """
function ViewerApp({ initialData }: { initialData?: any }) {
  const [zoom, setZoom] = useState(1);
  const content = initialData?.content || '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1"><circle cx="12" cy="12" r="10"/></svg>';
  
  return (
    <div className="flex flex-col h-full bg-black/40 text-gray-200">
      <div className="h-12 border-b border-white/10 flex items-center px-4 gap-4 bg-black/20">
        <span className="font-medium text-sm">{initialData?.name || 'Image Viewer (Beta)'}</span>
        <div className="flex-1"></div>
        <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-1.5 hover:bg-white/10 rounded-md"><Minus size={16}/></button>
        <span className="text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} className="p-1.5 hover:bg-white/10 rounded-md"><Plus size={16}/></button>
      </div>
      <div className="flex-1 overflow-auto flex items-center justify-center p-8">
        <div style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s' }} dangerouslySetInnerHTML={{ __html: content }} className="max-w-full max-h-full object-contain" />
      </div>
    </div>
  );
}

function NotepadApp({ initialData }: { initialData?: any }) {
  const [content, setContent] = useState(initialData?.content || '');
  
  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300 font-mono text-sm">
      <div className="h-10 bg-[#2d2d2d] flex items-center px-4 text-xs border-b border-black/50">
        {initialData?.name || 'Untitled.txt'} - Notepad
      </div>
      <textarea 
        className="flex-1 w-full bg-transparent p-4 resize-none outline-none text-gray-300"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}

function FilesApp({ openApp }: { openApp?: (app: AppData, initialData?: any) => void }) {
  const defaultFiles = [
    { id: 'fav1', name: 'Mục yêu thích', type: 'folder', parent: '/' },
    { id: 'fav2', name: 'Tài liệu', type: 'folder', parent: '/Mục yêu thích' },
    { id: 'fav3', name: 'Tải xuống', type: 'folder', parent: '/Mục yêu thích' },
    { id: 'fav4', name: 'Hình ảnh', type: 'folder', parent: '/Mục yêu thích' },
    { id: 'sys1', name: 'system', type: 'folder', parent: '/' },
    { id: 'sys2', name: 'Program', type: 'folder', parent: '/system' },
    { id: 'sys3', name: 'system', type: 'folder', parent: '/system' },
    { id: 'sys4', name: 'Menu', type: 'folder', parent: '/system' },
    { id: 'app1', name: 'note', type: 'folder', parent: '/system/Program' },
    { id: 'app1_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/note', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' },
    { id: 'app1_exec', name: 'Note.MTPA', type: 'app', parent: '/system/Program/note', appId: 'notes' },
    { id: 'app1_src', name: 'source', type: 'folder', parent: '/system/Program/note' },
    { id: 'app1_src1', name: 'source.js', type: 'file', parent: '/system/Program/note/source', content: '// Note App logic' },
    { id: 'app1_src2', name: 'ui.js', type: 'file', parent: '/system/Program/note/source', content: '// Note App UI' },
    { id: 'app2', name: 'notepad', type: 'folder', parent: '/system/Program' },
    { id: 'app2_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/notepad', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' },
    { id: 'app2_exec', name: 'Notepad.MTPA', type: 'app', parent: '/system/Program/notepad', appId: 'notepad' },
    { id: 'app2_src', name: 'source', type: 'folder', parent: '/system/Program/notepad' },
    { id: 'app2_src1', name: 'source.js', type: 'file', parent: '/system/Program/notepad/source', content: '// Notepad App logic' },
    { id: 'app2_src2', name: 'ui.js', type: 'file', parent: '/system/Program/notepad/source', content: '// Notepad App UI' },
    { id: 'app3', name: 'viewer', type: 'folder', parent: '/system/Program' },
    { id: 'app3_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/viewer', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>' },
    { id: 'app3_exec', name: 'Viewer.MTPA', type: 'app', parent: '/system/Program/viewer', appId: 'viewer' },
    { id: 'app3_src', name: 'source', type: 'folder', parent: '/system/Program/viewer' },
    { id: 'app3_src1', name: 'source.js', type: 'file', parent: '/system/Program/viewer/source', content: '// Viewer App logic' },
    { id: 'app3_src2', name: 'ui.js', type: 'file', parent: '/system/Program/viewer/source', content: '// Viewer App UI' }
  ];

  const [history, setHistory] = useState<string[]>(['/Mục yêu thích']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = history[historyIndex] || '/Mục yêu thích';
  
  const [isEditingPath, setIsEditingPath] = useState(false);
  const [pathInput, setPathInput] = useState('');
  
  const [mounted, setMounted] = useState(false);
  const [files, setFiles] = useState<any[]>(defaultFiles);
  
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, file: any | null} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('webos_files_v2');
    if (saved) {
      try { setFiles(JSON.parse(saved)); } catch (e) {}
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('webos_files_v2', JSON.stringify(files));
    }
  }, [files, mounted]);

  const currentFiles = files.filter(f => f.parent === currentPath);

  const navigateTo = (newPath: string) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newPath);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleOpen = (file: any) => {
    if (file.type === 'folder') {
      const newPath = currentPath === '/' ? \`/\${file.name}\` : \`\${currentPath}/\${file.name}\`;
      navigateTo(newPath);
    } else if (file.type === 'image' && file.name.endsWith('.svg')) {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'viewer')!, file);
    } else if (file.type === 'app') {
      const app = APP_REGISTRY.find(a => a.id === file.appId);
      if (app && openApp) openApp(app, file);
    } else if (file.name.endsWith('.note')) {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'notes')!, file);
    } else if (file.name.endsWith('.txt') || file.type === 'file') {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'notepad')!, file);
    } else {
      alert(\`Đang mở tệp: \${file.name}\`);
    }
  };

  const handleBack = () => {
    if (historyIndex > 0) setHistoryIndex(historyIndex - 1);
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1);
  };

  const handlePathSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      let p = pathInput.trim();
      if (!p.startsWith('/')) p = '/' + p;
      navigateTo(p);
      setIsEditingPath(false);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, file: any | null) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };
  
  const closeContextMenu = () => setContextMenu(null);

  const createItem = (type: string, extension: string = '') => {
    const name = prompt(\`Nhập tên \${type} mới:\`);
    if (name) {
      const fullName = extension ? (name.endsWith(extension) ? name : name + extension) : name;
      setFiles([...files, { id: Date.now().toString(), name: fullName, type: extension ? 'file' : 'folder', parent: currentPath, content: '' }]);
    }
    closeContextMenu();
  };

  const deleteFile = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa?')) {
      setFiles(files.filter(f => f.id !== id && !f.parent.startsWith(files.find(fi=>fi.id===id)?.parent + '/' + files.find(fi=>fi.id===id)?.name)));
    }
    closeContextMenu();
  };

  const renameFile = (id: string) => {
    const file = files.find(f => f.id === id);
    if (!file) return;
    const newName = prompt('Nhập tên mới:', file.name);
    if (newName && newName !== file.name) {
      setFiles(files.map(f => f.id === id ? { ...f, name: newName } : f));
    }
    closeContextMenu();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFiles([...files, {
          id: Date.now().toString(),
          name: file.name,
          type: file.type.startsWith('image/') ? 'image' : 'file',
          parent: currentPath,
          content: ev.target?.result as string
        }]);
      };
      reader.readAsDataURL(file);
    }
    closeContextMenu();
  };

  return (
    <div className="flex h-full text-sm font-light text-gray-300" onClick={closeContextMenu} onContextMenu={(e) => handleContextMenu(e, null)}>
      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
      
      {/* Sidebar */}
      <div className="w-48 border-r border-white/5 bg-black/20 p-4 flex flex-col gap-1 z-10">
        <div className="text-xs text-gray-500 uppercase tracking-widest mb-3 px-2 font-medium">Lối tắt</div>
        <button onClick={() => navigateTo('/Mục yêu thích')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/Mục yêu thích') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Home size={16} strokeWidth={1.5} /> Mục yêu thích
        </button>
        <button onClick={() => navigateTo('/system')} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith('/system') ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'}`}>
           <Settings size={16} strokeWidth={1.5} /> System
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-black/10 relative">
        <div className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-gradient-to-b from-white/5 to-transparent">
          <div className="flex items-center gap-4 flex-1">
             <div className="flex items-center gap-1 text-gray-400">
                <button onClick={handleBack} disabled={historyIndex === 0} className="p-1.5 hover:bg-white/10 rounded-md disabled:opacity-30"><ChevronLeft size={16}/></button>
                <button onClick={handleForward} disabled={historyIndex === history.length - 1} className="p-1.5 hover:bg-white/10 rounded-md disabled:opacity-30"><ChevronRight size={16}/></button>
             </div>
             <div className="flex-1 max-w-xl flex items-center gap-2">
               {isEditingPath ? (
                 <input 
                   autoFocus
                   type="text"
                   value={pathInput}
                   onChange={e => setPathInput(e.target.value)}
                   onKeyDown={handlePathSubmit}
                   onBlur={() => setIsEditingPath(false)}
                   className="w-full bg-black/40 border border-white/20 rounded-md px-3 py-1 text-white text-sm outline-none"
                 />
               ) : (
                 <div 
                   onClick={() => { setPathInput(currentPath); setIsEditingPath(true); }}
                   className="text-gray-200 font-light tracking-wide cursor-text hover:bg-white/5 px-2 py-1 rounded-md min-w-[200px]"
                 >
                   {currentPath}
                 </div>
               )}
             </div>
          </div>
        </div>

        {/* File Grid */}
        <div className="flex-1 p-6 overflow-auto grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-6 content-start">
           {currentFiles.map((f) => (
             <div 
               key={f.id} 
               onDoubleClick={() => handleOpen(f)}
               onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, f); }}
               className="flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group border-[0.5px] border-transparent hover:border-white/10"
             >
               <div className="text-gray-400 group-hover:text-blue-400 transition-colors [&>svg]:w-12 [&>svg]:h-12 [&>svg]:stroke-[1px]">
                 {f.type === 'folder' ? <Folder /> : 
                  f.type === 'app' ? <LayoutGrid /> : 
                  f.type === 'image' ? (f.content && f.content.includes('<svg') ? <div dangerouslySetInnerHTML={{__html: f.content}} className="w-12 h-12" /> : <ImageIcon />) : 
                  <FileText />}
               </div>
               <span className="text-sm font-light text-center truncate w-full group-hover:text-white transition-colors">{f.name}</span>
             </div>
           ))}
           {currentFiles.length === 0 && (
             <div className="col-span-full h-40 flex items-center justify-center text-gray-500">Thư mục trống</div>
           )}
        </div>
      </div>
      
      {/* Context Menu */}
      {contextMenu && (
        <div 
          className="fixed z-[100] bg-gray-900/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl py-2 min-w-[180px] overflow-hidden"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.file ? (
            <>
              <button onClick={() => handleOpen(contextMenu.file)} className="w-full text-left px-4 py-2 hover:bg-blue-500 hover:text-white transition-colors text-gray-300 flex items-center gap-2"><Folder size={14}/> Mở</button>
              <button onClick={() => renameFile(contextMenu.file.id)} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FileText size={14}/> Đổi tên</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => deleteFile(contextMenu.file.id)} className="w-full text-left px-4 py-2 hover:bg-red-500 hover:text-white transition-colors text-red-400 flex items-center gap-2"><Trash2 size={14}/> Xóa</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => { alert(\`Thuộc tính:\\nTên: \${contextMenu.file.name}\\nLoại: \${contextMenu.file.type}\\nĐường dẫn: \${contextMenu.file.parent}\`); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Info size={14}/> Thuộc tính</button>
            </>
          ) : (
            <>
              <button onClick={() => createItem('thư mục')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FolderPlus size={14}/> Thư mục mới</button>
              <button onClick={() => createItem('ghi chú', '.note')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FilePlus size={14}/> Ghi chú mới (.note)</button>
              <button onClick={() => createItem('văn bản', '.txt')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FileText size={14}/> Tệp Text mới (.txt)</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Download size={14}/> Tải lên tệp</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
"""

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Replace FilesApp
import re
# Find function FilesApp() { ... }
start_idx = content.find("function FilesApp()")
if start_idx == -1:
    print("FilesApp not found")
    sys.exit(1)

# Find end of FilesApp. It ends before function NotesApp()
end_idx = content.find("function NotesApp()", start_idx)
if end_idx == -1:
    print("NotesApp not found")
    sys.exit(1)

content = content[:start_idx] + new_components + "\n\n" + content[end_idx:]

with open('app/page.tsx', 'w') as f:
    f.write(content)
print("Replaced successfully")
