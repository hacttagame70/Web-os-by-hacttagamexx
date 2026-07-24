import sys

new_notes = """
function NotesApp({ initialData }: { initialData?: any }) {
  const [notes, setNotes] = useState<{id: number, title: string, desc: string}[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState(initialData || null);

  useEffect(() => {
    setMounted(true);
    if (initialData) {
      setNotes([{ id: 1, title: initialData.name, desc: initialData.content || '' }]);
      setActiveId(1);
    } else {
      const saved = localStorage.getItem('webos_notes');
      if (saved) {
        try { 
          const parsed = JSON.parse(saved);
          setNotes(parsed); 
          if (parsed.length > 0) setActiveId(parsed[0].id);
        } catch (e) {}
      } else {
        const initial = [{ id: 1, title: 'Ghi chú đầu tiên', desc: 'Chào mừng đến với ứng dụng Ghi chú!' }];
        setNotes(initial);
        setActiveId(initial[0].id);
      }
    }
  }, [initialData]);

  useEffect(() => {
    if (mounted && !initialData) {
      localStorage.setItem('webos_notes', JSON.stringify(notes));
    }
  }, [notes, mounted, initialData]);

  const activeNoteIndex = notes.findIndex(n => n.id === activeId);
  const activeNote = activeNoteIndex !== -1 ? notes[activeNoteIndex] : null;

  useEffect(() => {
    if (editorRef.current && activeNote && editorRef.current.innerHTML !== activeNote.desc) {
      editorRef.current.innerHTML = activeNote.desc;
    }
  }, [activeId]);

  const handleAdd = () => {
    const newNote = { id: Date.now(), title: 'Ghi chú mới', desc: '' };
    setNotes([newNote, ...notes]);
    setActiveId(newNote.id);
  };

  const handleUpdate = (field: 'title' | 'desc', val: string) => {
    if (!activeNote) return;
    const newNotes = [...notes];
    newNotes[activeNoteIndex] = { ...activeNote, [field]: val };
    setNotes(newNotes);
  };

  const handleEditorInput = () => {
    if (editorRef.current) {
      handleUpdate('desc', editorRef.current.innerHTML);
    }
  };

  const formatDoc = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    if (editorRef.current) editorRef.current.focus();
  };

  const handleDelete = (id: number) => {
    const newNotes = notes.filter(n => n.id !== id);
    setNotes(newNotes);
    if (activeId === id) {
      setActiveId(newNotes.length > 0 ? newNotes[0].id : null);
    }
  };

  const handleSaveOS = () => {
    if (!activeNote) return;
    if (file) {
      const saved = localStorage.getItem('webos_files_v2');
      if (saved) {
        let files = JSON.parse(saved);
        files = files.map((f: any) => f.id === file.id ? { ...f, content: activeNote.desc, name: activeNote.title } : f);
        localStorage.setItem('webos_files_v2', JSON.stringify(files));
        setFile({ ...file, content: activeNote.desc, name: activeNote.title });
        alert('Đã lưu!');
      }
    } else {
      const name = prompt('Lưu thành (.note):', activeNote.title + '.note');
      if (name) {
        const saved = localStorage.getItem('webos_files_v2');
        let files = saved ? JSON.parse(saved) : [];
        const newFile = { id: Date.now().toString(), name, type: 'file', parent: '/Mục yêu thích', content: activeNote.desc };
        files.push(newFile);
        localStorage.setItem('webos_files_v2', JSON.stringify(files));
        setFile(newFile);
        alert('Đã lưu vào Mục yêu thích!');
      }
    }
  };

  return (
    <div className="flex h-full text-sm font-light text-gray-300">
      {/* Sidebar - hidden if initialData is provided */}
      {!initialData && (
        <div className="w-72 border-r border-white/5 bg-black/20 flex flex-col">
           <div className="h-14 border-b border-white/5 flex items-center px-4 justify-between bg-gradient-to-b from-white/5 to-transparent">
              <span className="font-light text-gray-200">Ghi chú của tôi</span>
              <button onClick={handleAdd} className="p-1.5 hover:bg-white/10 rounded-md text-gray-400 hover:text-white transition-colors"><Plus size={16}/></button>
           </div>
           <div className="flex-1 overflow-auto p-3 flex flex-col gap-2">
              {notes.map((n) => (
                <div key={n.id} onClick={() => setActiveId(n.id)} className={`p-4 rounded-xl cursor-pointer border-[0.5px] transition-all group relative ${activeId === n.id ? 'bg-white/10 border-white/10 shadow-lg' : 'hover:bg-white/5 border-transparent'}`}>
                   <div className={`font-medium truncate pr-6 ${activeId === n.id ? 'text-white' : 'text-gray-200'}`}>{n.title || 'Không có tiêu đề'}</div>
                   <div className="text-xs text-gray-500 truncate mt-1.5 line-clamp-2 whitespace-normal">{n.desc.replace(/<[^>]+>/g, '') || 'Không có nội dung'}</div>
                   <button onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }} className="absolute top-3 right-3 p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-md opacity-0 group-hover:opacity-100 transition-all">
                     <Trash2 size={14} />
                   </button>
                </div>
              ))}
              {notes.length === 0 && <div className="text-center text-gray-500 mt-10">Chưa có ghi chú</div>}
           </div>
        </div>
      )}
      
      {/* Editor */}
      <div className="flex-1 flex flex-col bg-black/10">
         <div className="h-14 border-b border-white/5 flex items-center px-4 gap-1.5 text-gray-400 bg-gradient-to-b from-white/5 to-transparent">
            {initialData && (
              <>
                <button onClick={handleSaveOS} className="px-3 py-1 hover:bg-white/10 hover:text-white rounded-md transition-colors text-xs border border-white/10 mr-2">Save</button>
                <div className="w-px h-4 bg-white/10 mr-2"></div>
              </>
            )}
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('bold')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Bold size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('italic')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Italic size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('underline')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Underline size={16} strokeWidth={1.5}/></button>
            <div className="w-px h-4 bg-white/10 mx-2"></div>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyLeft')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignLeft size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyCenter')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignCenter size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyRight')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignRight size={16} strokeWidth={1.5}/></button>
         </div>
         <div className="flex-1 p-10 overflow-auto">
            {activeNote ? (
              <>
                <input 
                  type="text" 
                  className="w-full bg-transparent text-3xl font-light text-white outline-none mb-6 placeholder-gray-600" 
                  placeholder="Tiêu đề..."
                  value={activeNote.title} 
                  onChange={(e) => handleUpdate('title', e.target.value)} 
                />
                <div 
                  ref={editorRef}
                  contentEditable
                  onInput={handleEditorInput}
                  className="w-full min-h-[80%] bg-transparent outline-none text-base text-gray-300 leading-relaxed font-light focus:ring-0" 
                  data-placeholder="Nội dung ghi chú..."
                />
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">Chọn hoặc tạo một ghi chú mới</div>
            )}
         </div>
      </div>
    </div>
  )
}
"""

with open('app/page.tsx', 'r') as f:
    content = f.read()

import re
start_idx = content.find("function NotesApp()")
if start_idx == -1:
    print("NotesApp not found")
    sys.exit(1)

end_idx = content.find("function SettingsApp", start_idx)
if end_idx == -1:
    print("SettingsApp not found")
    sys.exit(1)

content = content[:start_idx] + new_notes + "\n\n" + content[end_idx:]

with open('app/page.tsx', 'w') as f:
    f.write(content)
print("Replaced NotesApp")
