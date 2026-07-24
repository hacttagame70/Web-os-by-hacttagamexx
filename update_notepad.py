import sys

new_notepad = """
function NotepadApp({ initialData }: { initialData?: any }) {
  const [content, setContent] = useState(initialData?.content || '');
  const [file, setFile] = useState(initialData || null);
  
  const handleSave = () => {
    if (file) {
      const saved = localStorage.getItem('webos_files_v2');
      if (saved) {
        let files = JSON.parse(saved);
        files = files.map((f: any) => f.id === file.id ? { ...f, content } : f);
        localStorage.setItem('webos_files_v2', JSON.stringify(files));
        setFile({ ...file, content });
        alert('Đã lưu!');
      }
    } else {
      handleSaveAs();
    }
  };
  
  const handleSaveAs = () => {
    const name = prompt('Lưu thành (.txt):', file?.name || 'Untitled.txt');
    if (name) {
      const saved = localStorage.getItem('webos_files_v2');
      let files = saved ? JSON.parse(saved) : [];
      const newFile = { id: Date.now().toString(), name, type: 'file', parent: '/Mục yêu thích', content };
      files.push(newFile);
      localStorage.setItem('webos_files_v2', JSON.stringify(files));
      setFile(newFile);
      alert('Đã lưu!');
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300 font-mono text-sm">
      <div className="h-10 bg-[#2d2d2d] flex items-center px-4 gap-4 text-xs border-b border-black/50">
        <span className="flex-1">{file?.name || 'Untitled.txt'} - Notepad</span>
        <button onClick={handleSave} className="px-2 py-1 hover:bg-white/10 rounded">Save</button>
        <button onClick={handleSaveAs} className="px-2 py-1 hover:bg-white/10 rounded">Save As</button>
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
"""

with open('app/page.tsx', 'r') as f:
    content = f.read()

import re
content = re.sub(r'function NotepadApp\(\{ initialData \}: \{ initialData\?: any \}\) \{[\s\S]*?return \([\s\S]*?</div>\s*\);\s*\}', new_notepad.strip(), content)

with open('app/page.tsx', 'w') as f:
    f.write(content)
print("Replaced Notepad")
