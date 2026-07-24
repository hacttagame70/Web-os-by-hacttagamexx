'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { 
  Search, Grid, Clock, Check, X, Folder, FileText, Settings, Minus, Square, Circle,
  ChevronLeft, ChevronRight, LayoutGrid, List, Plus, Download, Home, Image as ImageIcon,
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, List as ListIcon, Palette,
  Wifi, Info, Trash2, FolderPlus, FilePlus,
  Clipboard as ClipboardIcon,
  Lock as LockIcon,
  Battery,
  Sun,
  VolumeX,
  Volume2,
  Bookmark,
  Copy,
  RotateCcw,
  RotateCw,
  Maximize2,
  Puzzle,
  Scissors,
  Link2,
  Globe,
  Terminal} from 'lucide-react';

const vertexShaderSource = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentShaderSource = `
precision highp float;
uniform vec2 iResolution;
uniform float iTime;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
               mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
}

// Optimized fbm (reduced iterations from 4 to 3 for better performance)
float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    const mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; ++i) { 
        v += a * noise(p);
        p = rot * p * 2.0 + vec2(5.0);
        a *= 0.5;
    }
    return v;
}

float waterHeight(vec2 p, float time) {
    vec2 p1 = p * 1.5 - vec2(time * 0.1, time * 0.05);
    vec2 p2 = p * 3.2 + vec2(time * 0.15, time * 0.1);
    
    float wave1 = fbm(p1);
    float wave2 = fbm(p2);
    
    float sharpWave = 1.0 - abs(sin(wave1 * 3.1415));
    sharpWave = pow(sharpWave, 2.0);
    
    return (sharpWave * 0.6 + wave2 * 0.15) * 0.4; 
}

float getSmokeDensity(vec3 p, float time) {
    if (p.y < -0.1 || p.y > 0.8) return 0.0;
    vec2 smokeUV = p.xz * 1.0 - vec2(time * 0.15, time * 0.05);
    vec2 q = vec2(fbm(smokeUV), fbm(smokeUV + vec2(2.4, 1.2)));
    float smoke = fbm(smokeUV + q * 1.5);
    float heightFade = smoothstep(0.8, 0.0, p.y);
    return smoothstep(0.2, 0.7, smoke) * heightFade * 0.5;
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution.xy) / iResolution.y;
    float time = iTime;

    vec3 ro = vec3(0.0, 0.35, -2.0); 
    vec3 rd = normalize(vec3(uv.x, uv.y - 0.02, 1.0));

    vec3 skyColor = vec3(0.04, 0.06, 0.09);
    vec3 waterBaseColor = vec3(0.01, 0.08, 0.12);
    vec3 col = skyColor;

    float t_water = 1e5;
    vec3 waterPos = vec3(0.0);
    
    if (rd.y < 0.0) {
        t_water = -ro.y / rd.y; 
        waterPos = ro + t_water * rd;
        
        for(int i=0; i<2; i++) {
            float h = waterHeight(waterPos.xz, time);
            t_water = -(ro.y - h) / rd.y;
            waterPos = ro + t_water * rd;
        }

        vec2 eps = vec2(0.008, 0.0);
        float hL = waterHeight(waterPos.xz - eps.xy, time);
        float hR = waterHeight(waterPos.xz + eps.xy, time);
        float hD = waterHeight(waterPos.xz - eps.yx, time);
        float hU = waterHeight(waterPos.xz + eps.yx, time);
        vec3 normal = normalize(vec3(hL - hR, 0.01, hD - hU));

        float fresnel = pow(1.0 - max(dot(normal, -rd), 0.0), 4.0);
        vec3 sunDir = normalize(vec3(1.0, 0.3, 1.0));
        vec3 refDir = reflect(rd, normal);
        float spec = pow(max(dot(refDir, sunDir), 0.0), 16.0) * 2.5;

        col = mix(waterBaseColor, skyColor * 2.0, fresnel) + vec3(spec);
    }

    float t_smoke = 0.0;
    float max_t = min(t_water, 7.0);
    
    // Optimized volumetric rendering: Reduced steps to 12
    float steps = 12.0; 
    float step_size = max_t / steps;
    
    float transmittance = 1.0;
    vec3 accumulatedSmokeColor = vec3(0.0);
    vec3 smokeLightColor = vec3(0.7, 0.72, 0.75);

    for (int i = 0; i < 12; i++) {
        if (t_smoke >= max_t) break;
        
        vec3 p = ro + t_smoke * rd;
        float density = getSmokeDensity(p, time);
        
        if (density > 0.001) {
            float opacity = density * step_size * 5.0;
            accumulatedSmokeColor += transmittance * opacity * smokeLightColor;
            transmittance *= (1.0 - opacity);
            
            if (transmittance < 0.02) {
                transmittance = 0.0;
                break;
            }
        }
        t_smoke += step_size;
    }

    col = accumulatedSmokeColor + transmittance * col;

    float fog = 1.0 - exp(-min(t_water, 7.0) * 0.12);
    col = mix(col, skyColor, fog);

    col = pow(col, vec3(0.4545));

    gl_FragColor = vec4(col, 1.0);
}
`;

function ShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl');
    if (!gl) return;

    const createShader = (gl: WebGLRenderingContext, type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1.0, -1.0,
         1.0, -1.0,
        -1.0,  1.0,
        -1.0,  1.0,
         1.0, -1.0,
         1.0,  1.0,
      ]),
      gl.STATIC_DRAW
    );

    const positionLocation = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const resolutionLocation = gl.getUniformLocation(program, 'iResolution');
    const timeLocation = gl.getUniformLocation(program, 'iTime');

    let animationFrameId: number;
    const startTime = Date.now();

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      }

      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform1f(timeLocation, (Date.now() - startTime) / 1000);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteBuffer(positionBuffer);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />;
}

// Complex App Components

function ViewerApp({ initialData }: { initialData?: any }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [fitMode, setFitMode] = useState<'fit'|'actual'>('fit');
  const containerRef = useRef<HTMLDivElement>(null);
  const content = initialData?.content || '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1"><circle cx="12" cy="12" r="10"/></svg>';
  const isDataUrl = typeof content === 'string' && content.startsWith('data:');
  const isInlineSvg = typeof content === 'string' && content.trim().startsWith('<svg');

  const handleRotate = () => setRotation(r => (r + 90) % 360);

  const handleFullscreen = () => {
    if (containerRef.current) {
      if (!document.fullscreenElement) containerRef.current.requestFullscreen();
      else document.exitFullscreen();
    }
  };

  const handleDownload = () => {
    if (isDataUrl) {
      const a = document.createElement('a');
      a.href = content;
      a.download = initialData?.name || 'image';
      a.click();
      return;
    }
    const blob = new Blob([content], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = initialData?.name || 'image.svg';
    a.click();
    URL.revokeObjectURL(url);
  };
  
  return (
    <div ref={containerRef} className="flex flex-col h-full bg-black/40 text-gray-200">
      <div className="h-12 border-b border-white/10 flex items-center px-4 gap-3 bg-black/20">
        <span className="font-medium text-sm truncate">{initialData?.name || 'Image Viewer'}</span>
        <div className="flex-1"></div>
        <button onClick={() => setFitMode(m => m === 'fit' ? 'actual' : 'fit')} className="px-2 py-1 text-xs hover:bg-white/10 rounded-md" title="Vừa khung / Cỡ thật">
          {fitMode === 'fit' ? 'Vừa khung' : 'Cỡ thật'}
        </button>
        <button onClick={handleRotate} className="p-1.5 hover:bg-white/10 rounded-md" title="Xoay 90°"><RotateCw size={16}/></button>
        <button onClick={() => setZoom(z => Math.max(0.25, z - 0.25))} className="p-1.5 hover:bg-white/10 rounded-md"><Minus size={16}/></button>
        <span className="text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(z => Math.min(4, z + 0.25))} className="p-1.5 hover:bg-white/10 rounded-md"><Plus size={16}/></button>
        <button onClick={handleDownload} className="p-1.5 hover:bg-white/10 rounded-md" title="Tải xuống"><Download size={16}/></button>
        <button onClick={handleFullscreen} className="p-1.5 hover:bg-white/10 rounded-md" title="Toàn màn hình"><Maximize2 size={16}/></button>
      </div>
      <div className="flex-1 overflow-auto flex items-center justify-center p-8">
        {isDataUrl ? (
          <img 
            src={content}
            style={{ 
              transform: `scale(${zoom}) rotate(${rotation}deg)`, 
              transition: 'transform 0.2s',
              maxWidth: fitMode === 'fit' ? '100%' : 'none',
              maxHeight: fitMode === 'fit' ? '100%' : 'none',
            }}
            className="object-contain"
            alt={initialData?.name || 'image'}
          />
        ) : (
          <div 
            style={{ 
              transform: `scale(${zoom}) rotate(${rotation}deg)`, 
              transition: 'transform 0.2s',
              width: fitMode === 'fit' ? '100%' : undefined,
              height: fitMode === 'fit' ? '100%' : undefined,
            }} 
            dangerouslySetInnerHTML={{ __html: isInlineSvg ? content : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#888;font-size:14px">Không thể xem trước định dạng này</div>` }} 
            className="max-w-full max-h-full object-contain" 
          />
        )}
      </div>
    </div>
  );
}

function SaveAsDialog({
  defaultName,
  defaultExt,
  extensions,
  folders,
  onConfirm,
  onCancel
}: {
  defaultName: string;
  defaultExt: string;
  extensions: string[];
  folders: string[];
  onConfirm: (name: string, ext: string, folder: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [ext, setExt] = useState(defaultExt);
  const [folder, setFolder] = useState(folders[0] || '/Mục yêu thích');

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50" onClick={onCancel}>
      <div 
        className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl w-[420px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-white text-base font-medium mb-5">Lưu thành</div>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block">Tên tệp</label>
            <div className="flex gap-2">
              <input 
                autoFocus
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)}
                className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/30"
              />
              <select value={ext} onChange={e => setExt(e.target.value)} className="bg-black/30 border border-white/10 rounded-lg px-2 py-2 text-sm text-gray-300 outline-none">
                {extensions.map(x => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block">Lưu vào thư mục</label>
            <select value={folder} onChange={e => setFolder(e.target.value)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 outline-none">
              {folders.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onCancel} className="px-4 py-2 rounded-lg text-sm text-gray-300 hover:bg-white/10 transition-colors">Hủy</button>
          <button 
            onClick={() => name.trim() && onConfirm(name.trim(), ext, folder)} 
            className="px-4 py-2 rounded-lg text-sm bg-blue-500 hover:bg-blue-600 text-white transition-colors"
          >
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
}

function getAllFolders(files: any[]): string[] {
  const folders = files.filter(f => f.type === 'folder').map(f => {
    return f.parent === '/' ? `/${f.name}` : `${f.parent}/${f.name}`;
  });
  return ['/Mục yêu thích', ...Array.from(new Set(folders)).filter(f => f !== '/Mục yêu thích')];
}

function TerminalApp({ openApp, closeApp }: { openApp?: (app: AppData, initialData?: any) => void; closeApp?: () => void }) {
  const [cwd, setCwd] = useState('/');
  const [lines, setLines] = useState<{ type: 'in'|'out'|'err', text: string }[]>([
    { type: 'out', text: 'MTOS Terminal [Version 1.0.0]' },
    { type: 'out', text: 'Type "help" to list all 50 available commands.' },
    { type: 'out', text: '' },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState(-1);
  const [aliases, setAliases] = useState<Record<string,string>>({});
  const [env, setEnv] = useState<Record<string,string>>({ USER: 'hacttagamexx', OS: 'MTOS', SHELL: '/bin/mtsh' });
  const [mountTime] = useState(Date.now());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight); }, [lines]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const getFiles = (): any[] => { try { return JSON.parse(localStorage.getItem('webos_files_v2') || '[]'); } catch { return []; } };
  const setFilesLS = (files: any[]) => localStorage.setItem('webos_files_v2', JSON.stringify(files));

  const print = (text: string, type: 'out'|'err' = 'out') => setLines(l => [...l, { type, text }]);

  const resolvePath = (arg: string): string => {
    if (!arg) return cwd;
    if (arg.startsWith('/')) return arg.replace(/\/+$/, '') || '/';
    if (arg === '..') {
      if (cwd === '/') return '/';
      const parts = cwd.split('/').filter(Boolean);
      parts.pop();
      return parts.length === 0 ? '/' : '/' + parts.join('/');
    }
    if (arg === '.') return cwd;
    return (cwd === '/' ? '/' : cwd + '/') + arg;
  };

  const findFolder = (path: string, files: any[]) => {
    if (path === '/') return true;
    const parts = path.split('/').filter(Boolean);
    const name = parts[parts.length - 1];
    const parent = '/' + parts.slice(0, -1).join('/');
    const normParent = parts.length === 1 ? '/' : parent;
    return files.find(f => f.name === name && f.parent === normParent && f.type === 'folder');
  };

  const findEntry = (name: string, files: any[]) => files.find(f => f.parent === cwd && f.name === name);

  const HELP: Record<string, string> = {
    help: 'help - list all commands', man: 'man <cmd> - show manual for a command',
    clear: 'clear - clear the screen', history: 'history - show command history',
    echo: 'echo <text> - print text', whoami: 'whoami - print current user',
    date: 'date - print current date/time', pwd: 'pwd - print working directory',
    ls: 'ls [path] - list directory contents', cd: 'cd <path> - change directory',
    cat: 'cat <file> - print file contents', mkdir: 'mkdir <name> - create a folder',
    touch: 'touch <name> - create an empty file', rm: 'rm <name> - delete file or folder',
    rmdir: 'rmdir <name> - delete an empty folder', mv: 'mv <old> <new> - rename an entry',
    cp: 'cp <src> <dest> - copy a file in current dir', find: 'find <term> - search filesystem by name',
    tree: 'tree - show directory tree from cwd', stat: 'stat <name> - show entry metadata',
    write: 'write <file> <text> - overwrite file content', append: 'append <file> <text> - append to file content',
    wc: 'wc <file> - word/line/char count', grep: 'grep <term> <file> - search text inside a file',
    du: 'du - show filesystem storage usage', df: 'df - show localStorage capacity estimate',
    apps: 'apps - list installed applications', 'menu-ls': 'menu-ls - list App Menu shortcuts',
    'menu-add': 'menu-add <appId> - add app shortcut to App Menu', 'menu-rm': 'menu-rm <appId> - remove app shortcut from App Menu',
    open: 'open <file> - open a file with its default app', run: 'run <appId> - launch an installed app',
    'settings-get': 'settings-get <key> - read a system setting', 'settings-set': 'settings-set <key> <value> - write a system setting',
    'reset-fs': 'reset-fs - factory reset the virtual filesystem', 'export-fs': 'export-fs - download filesystem as JSON',
    calc: 'calc <expr> - evaluate a math expression', uptime: 'uptime - show terminal session uptime',
    neofetch: 'neofetch - show system banner', sysinfo: 'sysinfo - show browser/system info',
    storage: 'storage - show localStorage usage in KB', ping: 'ping <host> - simulated network ping',
    alias: 'alias name=cmd - define a command alias', unalias: 'unalias <name> - remove an alias',
    aliases: 'aliases - list all defined aliases', export: 'export VAR=value - set an environment variable',
    env: 'env - list environment variables', unset: 'unset <VAR> - remove an environment variable',
    sudo: 'sudo <cmd> - run a command with elevated privileges', exit: 'exit - close the terminal window',
  };

  const runCommand = (raw: string) => {
    const line = raw.trim();
    print(`${env.USER}@mtos:${cwd}$ ${raw}`, 'out');
    if (!line) return;
    setHistory(h => [...h, raw]);
    setHistoryPos(-1);

    let cmdLine = line;
    const firstTok = cmdLine.split(' ')[0];
    if (aliases[firstTok]) cmdLine = aliases[firstTok] + cmdLine.slice(firstTok.length);

    const parts = cmdLine.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map(a => a.replace(/^"|"$/g, ''));
    const files = getFiles();

    switch (cmd) {
      case 'help':
        print('Available commands (50 total):');
        Object.values(HELP).forEach(h => print('  ' + h));
        break;
      case 'man':
        print(args[0] && HELP[args[0]] ? HELP[args[0]] : `No manual entry for "${args[0] || ''}"`, args[0] && HELP[args[0]] ? 'out' : 'err');
        break;
      case 'clear':
        setLines([]);
        break;
      case 'history':
        history.forEach((h, i) => print(`  ${i + 1}  ${h}`));
        break;
      case 'echo':
        print(args.join(' ').split(' ').map(w => env[w.replace(/^\$/, '')] !== undefined && w.startsWith('$') ? env[w.slice(1)] : w).join(' '));
        break;
      case 'whoami':
        print(env.USER);
        break;
      case 'date':
        print(new Date().toString());
        break;
      case 'pwd':
        print(cwd);
        break;
      case 'ls': {
        const target = resolvePath(args[0]);
        if (!findFolder(target, files)) { print(`ls: cannot access '${args[0] || target}': No such directory`, 'err'); break; }
        const items = files.filter(f => f.parent === target);
        if (items.length === 0) print('(empty)');
        else items.forEach(f => print(`${f.type === 'folder' ? 'd' : '-'}  ${f.name}`));
        break;
      }
      case 'cd': {
        const target = resolvePath(args[0] || '/');
        if (!findFolder(target, files)) { print(`cd: no such directory: ${args[0]}`, 'err'); break; }
        setCwd(target);
        break;
      }
      case 'cat': {
        const f = findEntry(args[0], files);
        if (!f) { print(`cat: ${args[0]}: No such file`, 'err'); break; }
        print(f.content || '(empty file)');
        break;
      }
      case 'mkdir':
        if (!args[0]) { print('mkdir: missing operand', 'err'); break; }
        setFilesLS([...files, { id: Date.now().toString(), name: args[0], type: 'folder', parent: cwd }]);
        print(`Created directory '${args[0]}'`);
        break;
      case 'touch':
        if (!args[0]) { print('touch: missing operand', 'err'); break; }
        setFilesLS([...files, { id: Date.now().toString(), name: args[0], type: 'file', parent: cwd, content: '' }]);
        print(`Created file '${args[0]}'`);
        break;
      case 'rm':
      case 'rmdir': {
        const f = findEntry(args[0], files);
        if (!f) { print(`${cmd}: ${args[0]}: No such entry`, 'err'); break; }
        const childPath = cwd === '/' ? `/${f.name}` : `${cwd}/${f.name}`;
        setFilesLS(files.filter(x => x.id !== f.id && !x.parent.startsWith(childPath)));
        print(`Removed '${args[0]}'`);
        break;
      }
      case 'mv': {
        const f = findEntry(args[0], files);
        if (!f) { print(`mv: ${args[0]}: No such entry`, 'err'); break; }
        setFilesLS(files.map(x => x.id === f.id ? { ...x, name: args[1] } : x));
        print(`Renamed '${args[0]}' to '${args[1]}'`);
        break;
      }
      case 'cp': {
        const f = findEntry(args[0], files);
        if (!f) { print(`cp: ${args[0]}: No such entry`, 'err'); break; }
        setFilesLS([...files, { ...f, id: Date.now().toString(), name: args[1] || (f.name + '.copy') }]);
        print(`Copied '${args[0]}' to '${args[1] || f.name + '.copy'}'`);
        break;
      }
      case 'find': {
        const matches = files.filter(f => f.name.toLowerCase().includes((args[0] || '').toLowerCase()));
        if (matches.length === 0) print('No matches found');
        else matches.forEach(f => print(`${f.parent === '/' ? '' : f.parent}/${f.name}`));
        break;
      }
      case 'tree': {
        const walk = (path: string, depth: number) => {
          files.filter(f => f.parent === path).forEach(f => {
            print('  '.repeat(depth) + (f.type === 'folder' ? '📁 ' : '📄 ') + f.name);
            if (f.type === 'folder') walk(path === '/' ? `/${f.name}` : `${path}/${f.name}`, depth + 1);
          });
        };
        walk(cwd, 0);
        break;
      }
      case 'stat': {
        const f = findEntry(args[0], files);
        if (!f) { print(`stat: ${args[0]}: No such entry`, 'err'); break; }
        print(`Name: ${f.name}\nType: ${f.type}\nParent: ${f.parent}\nId: ${f.id}`);
        break;
      }
      case 'write': {
        const f = findEntry(args[0], files);
        const text = args.slice(1).join(' ');
        if (!f) { print(`write: ${args[0]}: No such file`, 'err'); break; }
        setFilesLS(files.map(x => x.id === f.id ? { ...x, content: text } : x));
        print(`Wrote ${text.length} bytes to '${args[0]}'`);
        break;
      }
      case 'append': {
        const f = findEntry(args[0], files);
        const text = args.slice(1).join(' ');
        if (!f) { print(`append: ${args[0]}: No such file`, 'err'); break; }
        setFilesLS(files.map(x => x.id === f.id ? { ...x, content: (x.content || '') + text } : x));
        print(`Appended ${text.length} bytes to '${args[0]}'`);
        break;
      }
      case 'wc': {
        const f = findEntry(args[0], files);
        if (!f) { print(`wc: ${args[0]}: No such file`, 'err'); break; }
        const c = f.content || '';
        print(`${c.split('\n').length} lines  ${c.trim() ? c.trim().split(/\s+/).length : 0} words  ${c.length} chars`);
        break;
      }
      case 'grep': {
        const f = findEntry(args[1], files);
        if (!f) { print(`grep: ${args[1]}: No such file`, 'err'); break; }
        const matched = (f.content || '').split('\n').filter((l: string) => l.toLowerCase().includes((args[0] || '').toLowerCase()));
        if (matched.length === 0) print('No matches found');
        else matched.forEach((l: string) => print(l));
        break;
      }
      case 'du': {
        const size = JSON.stringify(files).length;
        print(`Total filesystem size: ${(size / 1024).toFixed(2)} KB across ${files.length} entries`);
        break;
      }
      case 'df': {
        let total = 0;
        for (const k in localStorage) total += (localStorage.getItem(k) || '').length;
        print(`Estimated localStorage usage: ${(total / 1024).toFixed(2)} KB / ~5120 KB`);
        break;
      }
      case 'apps':
        APP_REGISTRY.forEach(a => print(`  ${a.id.padEnd(12)} ${a.title}`));
        break;
      case 'menu-ls': {
        const links = files.filter(f => f.parent === '/system/Menu' && f.type === 'shortcut');
        if (links.length === 0) print('App Menu is empty');
        else links.forEach(l => print(`  ${l.name} -> ${l.appId}`));
        break;
      }
      case 'menu-add': {
        const app = APP_REGISTRY.find(a => a.id === args[0]);
        if (!app) { print(`menu-add: unknown app '${args[0]}'`, 'err'); break; }
        const linkName = `${args[0]}.pa.link`;
        if (files.some(f => f.parent === '/system/Menu' && f.name === linkName)) { print('Shortcut already exists'); break; }
        setFilesLS([...files, { id: 'link_' + Date.now(), name: linkName, type: 'shortcut', parent: '/system/Menu', appId: args[0] }]);
        print(`Added '${app.title}' to App Menu`);
        break;
      }
      case 'menu-rm': {
        const link = files.find(f => f.parent === '/system/Menu' && f.appId === args[0]);
        if (!link) { print(`menu-rm: no shortcut for '${args[0]}'`, 'err'); break; }
        setFilesLS(files.filter(f => f.id !== link.id));
        print(`Removed shortcut for '${args[0]}'`);
        break;
      }
      case 'open': {
        const f = findEntry(args[0], files);
        if (!f) { print(`open: ${args[0]}: No such file`, 'err'); break; }
        const targetApp = f.type === 'app' || f.type === 'shortcut' ? APP_REGISTRY.find(a => a.id === f.appId) : APP_REGISTRY.find(a => a.id === 'notepad');
        if (targetApp && openApp) { openApp(targetApp, f); print(`Opening '${args[0]}'...`); }
        break;
      }
      case 'run': {
        const app = APP_REGISTRY.find(a => a.id === args[0]);
        if (!app) { print(`run: unknown app '${args[0]}'`, 'err'); break; }
        if (openApp) { openApp(app); print(`Launched ${app.title}`); }
        break;
      }
      case 'settings-get': {
        const v = localStorage.getItem(`webos_${args[0]}`);
        print(v !== null ? v : `settings-get: unknown key '${args[0]}'`, v !== null ? 'out' : 'err');
        break;
      }
      case 'settings-set': {
        if (!args[0] || args[1] === undefined) { print('settings-set: usage: settings-set <key> <value>', 'err'); break; }
        localStorage.setItem(`webos_${args[0]}`, args.slice(1).join(' '));
        print(`Set webos_${args[0]} = ${args.slice(1).join(' ')} (restart app to see visual changes)`);
        break;
      }
      case 'reset-fs':
        localStorage.removeItem('webos_files_v2');
        print('Filesystem reset. Reopen Files app to see factory defaults.');
        break;
      case 'export-fs': {
        const blob = new Blob([JSON.stringify(files, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'mtos-filesystem.json'; a.click();
        URL.revokeObjectURL(url);
        print('Filesystem exported as mtos-filesystem.json');
        break;
      }
      case 'calc': {
        const expr = args.join(' ');
        if (!/^[0-9+\-*/().\s]+$/.test(expr)) { print('calc: invalid expression', 'err'); break; }
        try { print(String(Function(`"use strict"; return (${expr})`)())); } catch { print('calc: invalid expression', 'err'); }
        break;
      }
      case 'uptime':
        print(`Session uptime: ${Math.floor((Date.now() - mountTime) / 1000)}s`);
        break;
      case 'neofetch':
        print('       .--.       user@mtos');
        print('      |o_o |      -----------');
        print('      |:_/ |      OS: MTOS Web Edition');
        print('     //   \\ \\     Shell: mtsh');
        print('    (|     | )    Uptime: ' + Math.floor((Date.now() - mountTime) / 1000) + 's');
        print('   /\'\\_   _/`\\    Renderer: WebGL2 Raymarcher');
        print('   \\___)=(___/');
        break;
      case 'sysinfo':
        print(`Platform: ${navigator.platform}`);
        print(`User Agent: ${navigator.userAgent}`);
        print(`Screen: ${window.screen.width}x${window.screen.height}`);
        print(`Language: ${navigator.language}`);
        break;
      case 'storage': {
        Object.keys(localStorage).filter(k => k.startsWith('webos_')).forEach(k => {
          print(`  ${k.padEnd(24)} ${((localStorage.getItem(k) || '').length / 1024).toFixed(2)} KB`);
        });
        break;
      }
      case 'ping':
        print(`PING ${args[0] || 'localhost'}: simulated environment, no real network access.`);
        print(`64 bytes from ${args[0] || 'localhost'}: time=${(Math.random() * 20 + 1).toFixed(1)}ms (simulated)`);
        break;
      case 'alias': {
        const m = args.join(' ').match(/^(\w[\w-]*)=(.+)$/);
        if (!m) { print('alias: usage: alias name=command', 'err'); break; }
        setAliases(a => ({ ...a, [m[1]]: m[2] }));
        print(`Alias set: ${m[1]}='${m[2]}'`);
        break;
      }
      case 'unalias':
        setAliases(a => { const n = { ...a }; delete n[args[0]]; return n; });
        print(`Alias removed: ${args[0]}`);
        break;
      case 'aliases':
        if (Object.keys(aliases).length === 0) print('No aliases defined');
        else Object.entries(aliases).forEach(([k, v]) => print(`  ${k}='${v}'`));
        break;
      case 'export': {
        const m = args.join(' ').match(/^(\w+)=(.*)$/);
        if (!m) { print('export: usage: export VAR=value', 'err'); break; }
        setEnv(e => ({ ...e, [m[1]]: m[2] }));
        print(`${m[1]}=${m[2]}`);
        break;
      }
      case 'env':
        Object.entries(env).forEach(([k, v]) => print(`${k}=${v}`));
        break;
      case 'unset':
        setEnv(e => { const n = { ...e }; delete n[args[0]]; return n; });
        break;
      case 'sudo':
        print('Permission granted. Running with elevated privileges.');
        if (args.length) runCommand(args.join(' '));
        break;
      case 'exit':
        if (closeApp) closeApp();
        break;
      default:
        print(`mtsh: command not found: ${cmd}. Type "help" for a list of commands.`, 'err');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const pos = historyPos === -1 ? history.length - 1 : Math.max(0, historyPos - 1);
      setHistoryPos(pos);
      setInput(history[pos]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyPos === -1) return;
      const pos = historyPos + 1;
      if (pos >= history.length) { setHistoryPos(-1); setInput(''); }
      else { setHistoryPos(pos); setInput(history[pos]); }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300 font-mono text-[13px]" onClick={() => inputRef.current?.focus()}>
      <div className="h-10 bg-[#2d2d2d] flex items-center px-4 text-xs border-b border-black/50 text-gray-400">
        Terminal — mtsh — {cwd}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-auto p-3 whitespace-pre-wrap leading-relaxed">
        {lines.map((l, i) => (
          <div key={i} className={l.type === 'err' ? 'text-red-400' : l.type === 'in' ? 'text-white' : 'text-gray-300'}>{l.text}</div>
        ))}
        <div className="flex items-center gap-2">
          <span className="text-green-400 flex-shrink-0">{env.USER}@mtos:{cwd}$</span>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none text-white"
            autoFocus
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
}

function BrowserApp() {
  const [url, setUrl] = useState('mtos://home');

  return (
    <div className="flex flex-col h-full bg-[#0f0f10] text-gray-300">
      <div className="h-12 border-b border-white/10 flex items-center gap-3 px-4 bg-black/20">
        <div className="flex items-center gap-1 text-gray-500">
          <button className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-30" disabled><ChevronLeft size={16}/></button>
          <button className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-30" disabled><ChevronRight size={16}/></button>
          <button className="p-1.5 rounded-md hover:bg-white/10"><RotateCcw size={14}/></button>
        </div>
        <div className="flex-1 flex items-center gap-2 bg-black/30 border border-white/10 rounded-full px-4 py-1.5">
          <LockIcon size={12} className="text-gray-500"/>
          <input value={url} onChange={e => setUrl(e.target.value)} className="flex-1 bg-transparent text-xs text-gray-300 outline-none" />
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/5 border-[0.5px] border-white/10 flex items-center justify-center">
            <Globe size={36} strokeWidth={1} className="text-gray-500" />
          </div>
          <div className="text-xl font-light text-gray-200 mb-2">Coming Soon</div>
          <div className="text-sm text-gray-500 leading-relaxed">
            The MTOS Browser engine is still under construction. Real page rendering, tabs, and bookmarks are planned for a future update.
          </div>
        </div>
      </div>
    </div>
  );
}

function NotepadApp({ initialData }: { initialData?: any }) {
  const [content, setContent] = useState(initialData?.content || '');
  const [file, setFile] = useState(initialData || null);
  const [savedContent, setSavedContent] = useState(initialData?.content || '');
  const [wordWrap, setWordWrap] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [showFind, setShowFind] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isDirty = content !== savedContent;
  const lineCount = content ? content.split('\n').length : 1;
  const wordCountVal = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;
  const charCount = content.length;

  const handleReplaceAll = () => {
    if (!findText) return;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const newContent = content.replace(new RegExp(escaped, 'g'), replaceText);
    setContent(newContent);
  };

  const handleFindNext = () => {
    const ta = textareaRef.current;
    if (!ta || !findText) return;
    const idx = content.indexOf(findText, ta.selectionEnd || 0);
    const foundIdx = idx !== -1 ? idx : content.indexOf(findText);
    if (foundIdx !== -1) {
      ta.focus();
      ta.setSelectionRange(foundIdx, foundIdx + findText.length);
    }
  };
  
  const [showSaveAs, setShowSaveAs] = useState(false);

  const handleSave = () => {
    if (file) {
      const saved = localStorage.getItem('webos_files_v2');
      if (saved) {
        let files = JSON.parse(saved);
        files = files.map((f: any) => f.id === file.id ? { ...f, content } : f);
        localStorage.setItem('webos_files_v2', JSON.stringify(files));
        setFile({ ...file, content });
        setSavedContent(content);
      }
    } else {
      setShowSaveAs(true);
    }
  };
  
  const handleSaveAsConfirm = (name: string, ext: string, folder: string) => {
    const saved = localStorage.getItem('webos_files_v2');
    let files = saved ? JSON.parse(saved) : [];
    const fullName = name.endsWith(ext) ? name : `${name}${ext}`;
    const newFile = { id: Date.now().toString(), name: fullName, type: 'file', parent: folder, content };
    files.push(newFile);
    localStorage.setItem('webos_files_v2', JSON.stringify(files));
    setFile(newFile);
    setSavedContent(content);
    setShowSaveAs(false);
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300 font-mono text-sm">
      <div className="h-10 bg-[#2d2d2d] flex items-center px-4 gap-4 text-xs border-b border-black/50">
        <span className="flex-1 flex items-center gap-1.5">
          {file?.name || 'Untitled.txt'} - Notepad
          {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" title="Chưa lưu"></span>}
        </span>
        <button onClick={() => setShowFind(v => !v)} className="px-2 py-1 hover:bg-white/10 rounded flex items-center gap-1"><Search size={12}/> Find</button>
        <button onClick={() => setWordWrap(v => !v)} className={`px-2 py-1 hover:bg-white/10 rounded ${wordWrap ? 'text-blue-400' : ''}`}>Wrap</button>
        <div className="flex items-center gap-1">
          <button onClick={() => setFontSize(f => Math.max(10, f - 1))} className="px-1.5 hover:bg-white/10 rounded"><Minus size={12}/></button>
          <span className="w-6 text-center">{fontSize}</span>
          <button onClick={() => setFontSize(f => Math.min(28, f + 1))} className="px-1.5 hover:bg-white/10 rounded"><Plus size={12}/></button>
        </div>
        <button onClick={handleSave} className="px-2 py-1 hover:bg-white/10 rounded">Save</button>
        <button onClick={() => setShowSaveAs(true)} className="px-2 py-1 hover:bg-white/10 rounded">Save As</button>
      </div>
      {showSaveAs && (
        <SaveAsDialog
          defaultName={(file?.name || 'Untitled').replace(/\.[^/.]+$/, '')}
          defaultExt=".txt"
          extensions={['.txt', '.md', '.js', '.json', '.css', '.html']}
          folders={getAllFolders(JSON.parse(localStorage.getItem('webos_files_v2') || '[]'))}
          onConfirm={handleSaveAsConfirm}
          onCancel={() => setShowSaveAs(false)}
        />
      )}
      {showFind && (
        <div className="h-10 bg-[#252525] flex items-center px-4 gap-2 text-xs border-b border-black/50">
          <input value={findText} onChange={e => setFindText(e.target.value)} placeholder="Tìm..." className="bg-black/30 border border-white/10 rounded px-2 py-1 outline-none w-40" />
          <button onClick={handleFindNext} className="px-2 py-1 hover:bg-white/10 rounded">Tiếp theo</button>
          <input value={replaceText} onChange={e => setReplaceText(e.target.value)} placeholder="Thay bằng..." className="bg-black/30 border border-white/10 rounded px-2 py-1 outline-none w-40" />
          <button onClick={handleReplaceAll} className="px-2 py-1 hover:bg-white/10 rounded">Thay tất cả</button>
          <div className="flex-1"></div>
          <button onClick={() => setShowFind(false)} className="p-1 hover:bg-white/10 rounded"><X size={14}/></button>
        </div>
      )}
      <textarea 
        ref={textareaRef}
        className="flex-1 w-full bg-transparent p-4 outline-none text-gray-300"
        style={{ fontSize: `${fontSize}px`, whiteSpace: wordWrap ? 'pre-wrap' : 'pre', overflowWrap: wordWrap ? 'break-word' : 'normal' }}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        spellCheck={false}
        wrap={wordWrap ? 'soft' : 'off'}
      />
      <div className="h-6 bg-[#2d2d2d] flex items-center px-4 gap-4 text-[11px] text-gray-500 border-t border-black/50">
        <span>Dòng: {lineCount}</span>
        <span>Từ: {wordCountVal}</span>
        <span>Ký tự: {charCount}</span>
        <div className="flex-1"></div>
        <span>{isDirty ? 'Chưa lưu' : 'Đã lưu'}</span>
      </div>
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

    // --- App: Ghi chú (notes) ---
    { id: 'app1', name: 'note', type: 'folder', parent: '/system/Program' },
    { id: 'app1_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/note', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' },
    { id: 'app1_starter', name: 'starter.json', type: 'file', parent: '/system/Program/note', content: JSON.stringify({ id: 'notes', name: 'Ghi chú', version: '1.0.0', description: 'Ứng dụng ghi chú rich-text', entry: 'source/source.js' }, null, 2) },
    { id: 'app1_exec', name: 'note.pa', type: 'app', parent: '/system/Program/note', appId: 'notes' },
    { id: 'app1_src', name: 'source', type: 'folder', parent: '/system/Program/note' },
    { id: 'app1_src1', name: 'source.js', type: 'file', parent: '/system/Program/note/source', content: '// Note App logic' },
    { id: 'app1_src2', name: 'ui.js', type: 'file', parent: '/system/Program/note/source', content: '// Note App UI' },

    // --- App: Notepad ---
    { id: 'app2', name: 'notepad', type: 'folder', parent: '/system/Program' },
    { id: 'app2_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/notepad', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' },
    { id: 'app2_starter', name: 'starter.json', type: 'file', parent: '/system/Program/notepad', content: JSON.stringify({ id: 'notepad', name: 'Notepad', version: '1.0.0', description: 'Trình soạn thảo văn bản thuần', entry: 'source/source.js' }, null, 2) },
    { id: 'app2_exec', name: 'notepad.pa', type: 'app', parent: '/system/Program/notepad', appId: 'notepad' },
    { id: 'app2_src', name: 'source', type: 'folder', parent: '/system/Program/notepad' },
    { id: 'app2_src1', name: 'source.js', type: 'file', parent: '/system/Program/notepad/source', content: '// Notepad App logic' },
    { id: 'app2_src2', name: 'ui.js', type: 'file', parent: '/system/Program/notepad/source', content: '// Notepad App UI' },

    // --- App: Viewer ---
    { id: 'app3', name: 'viewer', type: 'folder', parent: '/system/Program' },
    { id: 'app3_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/viewer', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>' },
    { id: 'app3_starter', name: 'starter.json', type: 'file', parent: '/system/Program/viewer', content: JSON.stringify({ id: 'viewer', name: 'Viewer', version: '1.0.0', description: 'Trình xem ảnh đa định dạng', entry: 'source/source.js' }, null, 2) },
    { id: 'app3_exec', name: 'viewer.pa', type: 'app', parent: '/system/Program/viewer', appId: 'viewer' },
    { id: 'app3_src', name: 'source', type: 'folder', parent: '/system/Program/viewer' },
    { id: 'app3_src1', name: 'source.js', type: 'file', parent: '/system/Program/viewer/source', content: '// Viewer App logic' },
    { id: 'app3_src2', name: 'ui.js', type: 'file', parent: '/system/Program/viewer/source', content: '// Viewer App UI' },

    // --- App: Tệp (files) ---
    { id: 'app4', name: 'files', type: 'folder', parent: '/system/Program' },
    { id: 'app4_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/files', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>' },
    { id: 'app4_starter', name: 'starter.json', type: 'file', parent: '/system/Program/files', content: JSON.stringify({ id: 'files', name: 'Tệp', version: '1.0.0', description: 'Trình quản lý tệp hệ thống', entry: 'source/source.js' }, null, 2) },
    { id: 'app4_exec', name: 'files.pa', type: 'app', parent: '/system/Program/files', appId: 'files' },
    { id: 'app4_src', name: 'source', type: 'folder', parent: '/system/Program/files' },
    { id: 'app4_src1', name: 'source.js', type: 'file', parent: '/system/Program/files/source', content: '// Files App logic' },

    // --- App: Cài đặt (settings) ---
    { id: 'app5', name: 'settings', type: 'folder', parent: '/system/Program' },
    { id: 'app5_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/settings', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' },
    { id: 'app5_starter', name: 'starter.json', type: 'file', parent: '/system/Program/settings', content: JSON.stringify({ id: 'settings', name: 'Cài đặt', version: '1.0.0', description: 'Cài đặt hệ thống', entry: 'source/source.js' }, null, 2) },
    { id: 'app5_exec', name: 'settings.pa', type: 'app', parent: '/system/Program/settings', appId: 'settings' },
    { id: 'app5_src', name: 'source', type: 'folder', parent: '/system/Program/settings' },
    { id: 'app5_src1', name: 'source.js', type: 'file', parent: '/system/Program/settings/source', content: '// Settings App logic' },

    // --- App: Terminal ---
    { id: 'app6', name: 'terminal', type: 'folder', parent: '/system/Program' },
    { id: 'app6_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/terminal', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>' },
    { id: 'app6_starter', name: 'starter.json', type: 'file', parent: '/system/Program/terminal', content: JSON.stringify({ id: 'terminal', name: 'Terminal', version: '1.0.0', description: '50-command system shell (mtsh)', entry: 'source/source.js' }, null, 2) },
    { id: 'app6_exec', name: 'terminal.pa', type: 'app', parent: '/system/Program/terminal', appId: 'terminal' },
    { id: 'app6_src', name: 'source', type: 'folder', parent: '/system/Program/terminal' },
    { id: 'app6_src1', name: 'source.js', type: 'file', parent: '/system/Program/terminal/source', content: '// Terminal App logic (mtsh)' },

    // --- App: Browser ---
    { id: 'app7', name: 'browser', type: 'folder', parent: '/system/Program' },
    { id: 'app7_icon', name: 'icon.svg', type: 'image', parent: '/system/Program/browser', content: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' },
    { id: 'app7_starter', name: 'starter.json', type: 'file', parent: '/system/Program/browser', content: JSON.stringify({ id: 'browser', name: 'Browser', version: '0.1.0', description: 'Web browser (coming soon)', entry: 'source/source.js' }, null, 2) },
    { id: 'app7_exec', name: 'browser.pa', type: 'app', parent: '/system/Program/browser', appId: 'browser' },
    { id: 'app7_src', name: 'source', type: 'folder', parent: '/system/Program/browser' },
    { id: 'app7_src1', name: 'source.js', type: 'file', parent: '/system/Program/browser/source', content: '// Browser App logic (coming soon)' },

    // --- Menu shortcuts (.pa.link) - quyết định app nào hiện trong App Menu ---
    { id: 'link_files', name: 'files.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'files' },
    { id: 'link_notes', name: 'note.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'notes' },
    { id: 'link_notepad', name: 'notepad.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'notepad' },
    { id: 'link_viewer', name: 'viewer.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'viewer' },
    { id: 'link_settings', name: 'settings.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'settings' },
    { id: 'link_terminal', name: 'terminal.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'terminal' },
    { id: 'link_browser', name: 'browser.pa.link', type: 'shortcut', parent: '/system/Menu', appId: 'browser' },
  ];

  const [history, setHistory] = useState<string[]>(['/Mục yêu thích']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = history[historyIndex] || '/Mục yêu thích';
  
  const [isEditingPath, setIsEditingPath] = useState(false);
  const [pathInput, setPathInput] = useState('');
  
  const [mounted, setMounted] = useState(false);
  const [files, setFiles] = useState<any[]>(defaultFiles);

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name'|'type'>('name');
  const [viewMode, setViewMode] = useState<'grid'|'list'>('grid');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openWithFile, setOpenWithFile] = useState<any>(null);
  const [clipboard, setClipboard] = useState<{ file: any, mode: 'copy'|'cut' } | null>(null);
  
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

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'c' && selectedIds.length === 1) {
        const f = files.find(fi => fi.id === selectedIds[0]);
        if (f) setClipboard({ file: f, mode: 'copy' });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'x' && selectedIds.length === 1) {
        const f = files.find(fi => fi.id === selectedIds[0]);
        if (f) setClipboard({ file: f, mode: 'cut' });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        handlePaste();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIds, files, clipboard, currentPath]);

  const currentFiles = files
    .filter(f => f.parent === currentPath)
    .filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'type') {
        if (a.type !== b.type) return a.type.localeCompare(b.type);
      }
      return a.name.localeCompare(b.name);
    });

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    } else {
      setSelectedIds([id]);
    }
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0) return;
    if (confirm(`Xóa ${selectedIds.length} mục đã chọn?`)) {
      setFiles(files.filter(f => !selectedIds.includes(f.id)));
      setSelectedIds([]);
    }
  };

  const navigateTo = (newPath: string) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newPath);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const IMAGE_EXTENSIONS = ['.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'];

  const isImageFile = (name: string) => IMAGE_EXTENSIONS.some(ext => name.toLowerCase().endsWith(ext));

  const handleOpen = (file: any) => {
    if (file.type === 'folder') {
      const newPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
      navigateTo(newPath);
    } else if (file.type === 'shortcut') {
      const app = APP_REGISTRY.find(a => a.id === file.appId);
      if (app && openApp) openApp(app);
    } else if (file.type === 'app') {
      const app = APP_REGISTRY.find(a => a.id === file.appId);
      if (app && openApp) openApp(app, file);
    } else if (file.type === 'image' || isImageFile(file.name)) {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'viewer')!, file);
    } else if (file.name.endsWith('.note')) {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'notes')!, file);
    } else if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.js') || file.name.endsWith('.json') || file.name.endsWith('.css') || file.name.endsWith('.html') || file.type === 'file') {
      if (openApp) openApp(APP_REGISTRY.find(a => a.id === 'notepad')!, file);
    } else {
      setOpenWithFile(file);
    }
  };

  const openWithApp = (appId: string) => {
    const app = APP_REGISTRY.find(a => a.id === appId);
    if (app && openApp && openWithFile) openApp(app, openWithFile);
    setOpenWithFile(null);
  };

  const handleCopy = (file: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setClipboard({ file, mode: 'copy' });
  };

  const handleCut = (file: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setClipboard({ file, mode: 'cut' });
  };

  const handlePaste = () => {
    if (!clipboard) return;
    const { file: src, mode } = clipboard;
    // Paste an app (.pa) into /system/Menu -> creates a .pa.link shortcut
    if (currentPath === '/system/Menu' && src.type === 'app') {
      const linkName = src.name.replace(/\.pa$/, '') + '.pa.link';
      if (files.some(f => f.parent === '/system/Menu' && f.name === linkName)) {
        alert('Shortcut này đã có trong Menu.');
        return;
      }
      const newLink = { id: 'link_' + Date.now(), name: linkName, type: 'shortcut', parent: '/system/Menu', appId: src.appId };
      setFiles([...files, newLink]);
      return;
    }
    // Normal copy/cut paste
    const newFile = { ...src, id: Date.now().toString(), parent: currentPath };
    if (mode === 'copy') {
      setFiles([...files, newFile]);
    } else {
      setFiles([...files.filter(f => f.id !== src.id), newFile]);
      setClipboard(null);
    }
  };

  const handleBack = () => {
    if (historyIndex > 0) setHistoryIndex(historyIndex - 1);
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1);
  };

  const handlePathSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      let p = pathInput.trim();
      if (!p.startsWith('/')) p = '/' + p;
      if (p === '/system' || p.startsWith('/system/')) {
         // Allow navigation to system folders by typing path explicitly
         navigateTo(p);
      } else {
         navigateTo(p);
      }
      setIsEditingPath(false);
    }
  };
  

  const handleContextMenu = (e: React.MouseEvent, file: any | null) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };
  
  const closeContextMenu = () => setContextMenu(null);

  const createItem = (type: string, extension: string = '') => {
    const name = prompt(`Nhập tên ${type} mới:`);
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
    <div className="flex h-full text-sm font-light text-gray-300" onClick={(e) => { closeContextMenu(); setSelectedIds([]); }} onContextMenu={(e) => handleContextMenu(e, null)}>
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
          <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
             <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"/>
                <input 
                  type="text" 
                  placeholder="Tìm kiếm..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="bg-black/30 border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-white/30 w-36"
                />
             </div>
             <select value={sortBy} onChange={e => setSortBy(e.target.value as 'name'|'type')} className="bg-black/30 border border-white/10 rounded-md px-2 py-1.5 text-xs text-gray-300 outline-none">
                <option value="name">Tên</option>
                <option value="type">Loại</option>
             </select>
             <button onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')} className="p-1.5 hover:bg-white/10 rounded-md text-gray-400 hover:text-white transition-colors" title="Chuyển chế độ xem">
                {viewMode === 'grid' ? <List size={16}/> : <LayoutGrid size={16}/>}
             </button>
             {selectedIds.length > 0 && (
               <button onClick={deleteSelected} className="p-1.5 hover:bg-red-500/20 rounded-md text-red-400 transition-colors" title={`Xóa ${selectedIds.length} mục`}>
                  <Trash2 size={16}/>
               </button>
             )}
          </div>
        </div>

        {/* File Grid / List */}
        {viewMode === 'grid' ? (
        <div className="flex-1 p-6 overflow-auto grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-6 content-start">
           {currentFiles.map((f) => (
             <div 
               key={f.id} 
               onClick={(e) => toggleSelect(f.id, e)}
               onDoubleClick={() => handleOpen(f)}
               onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, f); }}
               className={`flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group border-[0.5px] ${selectedIds.includes(f.id) ? 'bg-blue-500/10 border-blue-500/40' : 'border-transparent hover:border-white/10'}`}
             >
               <div className="text-gray-400 group-hover:text-blue-400 transition-colors [&>svg]:w-12 [&>svg]:h-12 [&>svg]:stroke-[1px] relative">
                 {f.type === 'folder' ? <Folder /> : 
                  f.type === 'shortcut' ? <div className="relative"><Puzzle /><Link2 size={14} className="absolute -bottom-1 -right-1 text-blue-400 bg-black/60 rounded-full p-0.5"/></div> :
                  f.type === 'app' ? <Puzzle /> : 
                  (f.type === 'image' || isImageFile(f.name)) ? (f.content && f.content.includes('<svg') ? <div dangerouslySetInnerHTML={{__html: f.content}} className="w-12 h-12" /> : f.content && f.content.startsWith('data:') ? <img src={f.content} className="w-12 h-12 object-cover rounded" /> : <ImageIcon />) : 
                  <FileText />}
               </div>
               <span className="text-sm font-light text-center truncate w-full group-hover:text-white transition-colors">{f.name}</span>
             </div>
           ))}
           {currentFiles.length === 0 && (
             <div className="col-span-full h-40 flex items-center justify-center text-gray-500">Thư mục trống</div>
           )}
        </div>
        ) : (
        <div className="flex-1 p-4 overflow-auto flex flex-col gap-0.5">
           {currentFiles.map((f) => (
             <div 
               key={f.id} 
               onClick={(e) => toggleSelect(f.id, e)}
               onDoubleClick={() => handleOpen(f)}
               onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, f); }}
               className={`flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors border-[0.5px] ${selectedIds.includes(f.id) ? 'bg-blue-500/10 border-blue-500/40' : 'border-transparent'}`}
             >
               <div className="text-gray-400 [&>svg]:w-5 [&>svg]:h-5 [&>svg]:stroke-[1.5px]">
                 {f.type === 'folder' ? <Folder /> : 
                  f.type === 'shortcut' ? <Link2 className="text-blue-400" /> :
                  f.type === 'app' ? <Puzzle /> : 
                  (f.type === 'image' || isImageFile(f.name)) ? (f.content && f.content.includes('<svg') ? <div dangerouslySetInnerHTML={{__html: f.content}} className="w-5 h-5" /> : f.content && f.content.startsWith('data:') ? <img src={f.content} className="w-5 h-5 object-cover rounded" /> : <ImageIcon />) : 
                  <FileText />}
               </div>
               <span className="flex-1 truncate">{f.name}</span>
               <span className="text-xs text-gray-500 uppercase w-16 text-right">{f.type}</span>
             </div>
           ))}
           {currentFiles.length === 0 && (
             <div className="h-40 flex items-center justify-center text-gray-500">Thư mục trống</div>
           )}
        </div>
        )}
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
              {contextMenu.file.type !== 'folder' && (
                <button onClick={() => { setOpenWithFile(contextMenu.file); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Puzzle size={14}/> Mở bằng...</button>
              )}
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={(e) => { handleCopy(contextMenu.file, e); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Copy size={14}/> Sao chép</button>
              <button onClick={(e) => { handleCut(contextMenu.file, e); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Scissors size={14}/> Cắt</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => renameFile(contextMenu.file.id)} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FileText size={14}/> Đổi tên</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => deleteFile(contextMenu.file.id)} className="w-full text-left px-4 py-2 hover:bg-red-500 hover:text-white transition-colors text-red-400 flex items-center gap-2"><Trash2 size={14}/> Xóa</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => { alert(`Thuộc tính:\nTên: ${contextMenu.file.name}\nLoại: ${contextMenu.file.type}\nĐường dẫn: ${contextMenu.file.parent}`); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Info size={14}/> Thuộc tính</button>
            </>
          ) : (
            <>
              {clipboard && (
                <>
                  <button onClick={() => { handlePaste(); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><ClipboardIcon size={14}/> Dán {clipboard.file.name}</button>
                  <div className="h-px bg-white/10 my-1"></div>
                </>
              )}
              <button onClick={() => createItem('thư mục')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FolderPlus size={14}/> Thư mục mới</button>
              <button onClick={() => createItem('ghi chú', '.note')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FilePlus size={14}/> Ghi chú mới (.note)</button>
              <button onClick={() => createItem('văn bản', '.txt')} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><FileText size={14}/> Tệp Text mới (.txt)</button>
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-4 py-2 hover:bg-white/10 transition-colors text-gray-300 flex items-center gap-2"><Download size={14}/> Tải lên tệp</button>
            </>
          )}
        </div>
      )}

      {openWithFile && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50" onClick={() => setOpenWithFile(null)}>
          <div className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl w-[380px] p-6" onClick={e => e.stopPropagation()}>
            <div className="text-white text-base font-medium mb-1">Mở bằng</div>
            <div className="text-xs text-gray-500 mb-5">Định dạng của "{openWithFile.name}" không có ứng dụng mặc định. Chọn ứng dụng:</div>
            <div className="flex flex-col gap-1">
              {APP_REGISTRY.filter(a => a.id !== 'files').map(app => (
                <button key={app.id} onClick={() => openWithApp(app.id)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors">
                  <div className="text-gray-300 [&>svg]:w-5 [&>svg]:h-5 [&>svg]:stroke-[1.5px]">{app.icon}</div>
                  <span className="text-sm text-gray-200">{app.title}</span>
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setOpenWithFile(null)} className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:bg-white/10 transition-colors">Hủy</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}



function NotesApp({ initialData }: { initialData?: any }) {
  const [notes, setNotes] = useState<{id: number, title: string, desc: string, pinned?: boolean}[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState(initialData || null);
  const [noteSearch, setNoteSearch] = useState('');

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

  const togglePin = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotes(notes.map(n => n.id === id ? { ...n, pinned: !n.pinned } : n));
  };

  const duplicateNote = (n: {id: number, title: string, desc: string, pinned?: boolean}, e: React.MouseEvent) => {
    e.stopPropagation();
    const copy = { ...n, id: Date.now(), title: n.title + ' (bản sao)', pinned: false };
    setNotes([copy, ...notes]);
    setActiveId(copy.id);
  };

  const exportNoteTxt = () => {
    if (!activeNote) return;
    const plainText = activeNote.desc.replace(/<[^>]+>/g, '');
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title || 'note'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = (activeNoteText: string) => activeNoteText ? activeNoteText.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length : 0;

  const visibleNotes = notes
    .filter(n => n.title.toLowerCase().includes(noteSearch.toLowerCase()) || n.desc.toLowerCase().includes(noteSearch.toLowerCase()))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const [showSaveAs, setShowSaveAs] = useState(false);

  const handleSaveOS = () => {
    if (!activeNote) return;
    if (file) {
      const saved = localStorage.getItem('webos_files_v2');
      if (saved) {
        let files = JSON.parse(saved);
        files = files.map((f: any) => f.id === file.id ? { ...f, content: activeNote.desc, name: activeNote.title } : f);
        localStorage.setItem('webos_files_v2', JSON.stringify(files));
        setFile({ ...file, content: activeNote.desc, name: activeNote.title });
      }
    } else {
      setShowSaveAs(true);
    }
  };

  const handleSaveAsConfirm = (name: string, ext: string, folder: string) => {
    if (!activeNote) return;
    const saved = localStorage.getItem('webos_files_v2');
    let files = saved ? JSON.parse(saved) : [];
    const fullName = name.endsWith(ext) ? name : `${name}${ext}`;
    const newFile = { id: Date.now().toString(), name: fullName, type: 'file', parent: folder, content: activeNote.desc };
    files.push(newFile);
    localStorage.setItem('webos_files_v2', JSON.stringify(files));
    setFile(newFile);
    setShowSaveAs(false);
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
           <div className="px-3 pt-3">
              <div className="relative">
                 <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"/>
                 <input 
                   type="text" 
                   placeholder="Tìm ghi chú..." 
                   value={noteSearch}
                   onChange={e => setNoteSearch(e.target.value)}
                   className="w-full bg-black/30 border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-white/30"
                 />
              </div>
           </div>
           <div className="flex-1 overflow-auto p-3 flex flex-col gap-2">
              {visibleNotes.map((n) => (
                <div key={n.id} onClick={() => setActiveId(n.id)} className={`p-4 rounded-xl cursor-pointer border-[0.5px] transition-all group relative ${activeId === n.id ? 'bg-white/10 border-white/10 shadow-lg' : 'hover:bg-white/5 border-transparent'}`}>
                   <div className={`font-medium truncate pr-14 flex items-center gap-1.5 ${activeId === n.id ? 'text-white' : 'text-gray-200'}`}>
                      {n.pinned && <Bookmark size={12} className="text-blue-400 flex-shrink-0" fill="currentColor" />}
                      {n.title || 'Không có tiêu đề'}
                   </div>
                   <div className="text-xs text-gray-500 truncate mt-1.5 line-clamp-2 whitespace-normal">{n.desc.replace(/<[^>]+>/g, '') || 'Không có nội dung'}</div>
                   <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <button onClick={(e) => togglePin(n.id, e)} className={`p-1.5 hover:bg-white/10 rounded-md ${n.pinned ? 'text-blue-400' : 'text-gray-500 hover:text-white'}`}>
                        <Bookmark size={14} fill={n.pinned ? 'currentColor' : 'none'} />
                      </button>
                      <button onClick={(e) => duplicateNote(n, e)} className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded-md">
                        <Copy size={14} />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }} className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-md">
                        <Trash2 size={14} />
                      </button>
                   </div>
                </div>
              ))}
              {visibleNotes.length === 0 && <div className="text-center text-gray-500 mt-10">Không tìm thấy ghi chú</div>}
           </div>
        </div>
      )}
      
      {/* Editor */}
      <div className="flex-1 flex flex-col bg-black/10">
         <div className="h-14 border-b border-white/5 flex items-center px-4 gap-1.5 text-gray-400 bg-gradient-to-b from-white/5 to-transparent">
            {initialData && (
              <>
                <button onClick={handleSaveOS} className="px-3 py-1 hover:bg-white/10 hover:text-white rounded-md transition-colors text-xs border border-white/10 mr-2">Save</button>
              </>
            )}
            {activeNote && (
              <button onClick={() => setShowSaveAs(true)} className="px-3 py-1 hover:bg-white/10 hover:text-white rounded-md transition-colors text-xs border border-white/10 mr-2">Save As</button>
            )}
            <div className="w-px h-4 bg-white/10 mr-2"></div>
            {showSaveAs && activeNote && (
              <SaveAsDialog
                defaultName={activeNote.title || 'Untitled'}
                defaultExt=".note"
                extensions={['.note', '.txt', '.md']}
                folders={getAllFolders(JSON.parse(localStorage.getItem('webos_files_v2') || '[]'))}
                onConfirm={handleSaveAsConfirm}
                onCancel={() => setShowSaveAs(false)}
              />
            )}
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('bold')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Bold size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('italic')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Italic size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('underline')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><Underline size={16} strokeWidth={1.5}/></button>
            <div className="w-px h-4 bg-white/10 mx-2"></div>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyLeft')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignLeft size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyCenter')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignCenter size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('justifyRight')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors"><AlignRight size={16} strokeWidth={1.5}/></button>
            <div className="w-px h-4 bg-white/10 mx-2"></div>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('insertUnorderedList')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors" title="Danh sách"><ListIcon size={16} strokeWidth={1.5}/></button>
            <button onMouseDown={(e) => { e.preventDefault(); formatDoc('undo')}} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors" title="Hoàn tác"><RotateCcw size={16} strokeWidth={1.5}/></button>
            <div className="flex-1"></div>
            {activeNote && <span className="text-xs text-gray-500 mr-2">{wordCount(activeNote.desc)} từ</span>}
            {activeNote && <button onClick={exportNoteTxt} className="p-1.5 hover:bg-white/10 hover:text-white rounded-md transition-colors" title="Xuất .txt"><Download size={16} strokeWidth={1.5}/></button>}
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


function SettingsApp({ 
  bgType, setBgType,
  glassEnabled, setGlassEnabled,
  accentColor, setAccentColor,
  brightness, setBrightness,
  volume, setVolume,
  clock24h, setClock24h
}: { 
  bgType: 'shader' | 'image', setBgType: (val: 'shader'|'image') => void,
  glassEnabled: boolean, setGlassEnabled: (val: boolean) => void,
  accentColor: string, setAccentColor: (val: string) => void,
  brightness: number, setBrightness: (val: number) => void,
  volume: number, setVolume: (val: number) => void,
  clock24h: boolean, setClock24h: (val: boolean) => void
}) {
  const [activeTab, setActiveTab] = useState('personal');
  const [storageInfo, setStorageInfo] = useState({ files: 0, notes: 0, total: 0 });

  useEffect(() => {
    if (activeTab === 'system') {
      const filesSize = (localStorage.getItem('webos_files_v2') || '').length;
      const notesSize = (localStorage.getItem('webos_notes') || '').length;
      setStorageInfo({ files: filesSize, notes: notesSize, total: filesSize + notesSize });
    }
  }, [activeTab]);

  const resetAppData = (key: string, label: string) => {
    if (confirm(`Xóa toàn bộ dữ liệu của "${label}"? Không thể hoàn tác.`)) {
      localStorage.removeItem(key);
      alert('Đã reset. Mở lại app để thấy thay đổi.');
    }
  };

  const ACCENT_PRESETS = ['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#22c55e', '#06b6d4'];

  return (
    <div className="flex h-full text-sm font-light text-gray-300">
       <div className="w-64 border-r border-white/5 bg-black/20 p-4 flex flex-col gap-2">
          <div onClick={() => setActiveTab('system')} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer transition-colors ${activeTab === 'system' ? 'bg-white/10 text-white border-[0.5px] border-white/10 shadow-lg' : 'hover:bg-white/5 text-gray-400'}`}>
             <Settings size={18} strokeWidth={1.5}/> Hệ thống
          </div>
          <div onClick={() => setActiveTab('personal')} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer transition-colors ${activeTab === 'personal' ? 'bg-white/10 text-white border-[0.5px] border-white/10 shadow-lg' : 'hover:bg-white/5 text-gray-400'}`}>
             <Palette size={18} strokeWidth={1.5}/> Cá nhân hóa
          </div>
          <div onClick={() => setActiveTab('network')} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer transition-colors ${activeTab === 'network' ? 'bg-white/10 text-white border-[0.5px] border-white/10 shadow-lg' : 'hover:bg-white/5 text-gray-400'}`}>
             <Wifi size={18} strokeWidth={1.5}/> Mạng & Internet
          </div>
          <div onClick={() => setActiveTab('about')} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer transition-colors ${activeTab === 'about' ? 'bg-white/10 text-white border-[0.5px] border-white/10 shadow-lg' : 'hover:bg-white/5 text-gray-400'}`}>
             <Info size={18} strokeWidth={1.5}/> Giới thiệu
          </div>
       </div>
       <div className="flex-1 p-10 overflow-auto bg-black/10">
          {activeTab === 'system' && (
             <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <h2 className="text-3xl font-light text-white mb-8 tracking-tight">Hệ thống</h2>
                <div className="space-y-6 max-w-2xl">
                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 backdrop-blur-xl">
                      <div className="text-base text-gray-200 mb-3 font-light">Độ sáng màn hình</div>
                      <div className="flex items-center gap-4 mb-4">
                         <Sun size={16} className="text-gray-500 flex-shrink-0"/>
                         <input type="range" min={40} max={100} value={brightness} onChange={e => setBrightness(Number(e.target.value))} className="w-full accent-blue-500" />
                         <span className="text-xs text-gray-400 w-10 text-right">{brightness}%</span>
                      </div>
                      <div className="h-px bg-white/10 mb-4"></div>
                      <div className="text-base text-gray-200 mb-3 font-light">Âm lượng hệ thống</div>
                      <div className="flex items-center gap-4">
                         {volume === 0 ? <VolumeX size={16} className="text-gray-500 flex-shrink-0"/> : <Volume2 size={16} className="text-gray-500 flex-shrink-0"/>}
                         <input type="range" min={0} max={100} value={volume} onChange={e => setVolume(Number(e.target.value))} className="w-full accent-blue-500" />
                         <span className="text-xs text-gray-400 w-10 text-right">{volume}%</span>
                      </div>
                      <div className="h-px bg-white/10 my-4"></div>
                      <div className="flex items-center justify-between">
                         <div>
                            <div className="text-base text-gray-200 font-light">Định dạng giờ 24h</div>
                            <div className="text-xs text-gray-500 mt-1">Tắt để hiển thị AM/PM</div>
                         </div>
                         <div onClick={() => setClock24h(!clock24h)} className={`w-12 h-6 rounded-full relative cursor-pointer shadow-inner shadow-black/50 transition-colors ${clock24h ? 'bg-blue-500' : 'bg-gray-700'}`}>
                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-all ${clock24h ? 'right-1' : 'left-1'}`}></div>
                         </div>
                      </div>
                   </div>

                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 backdrop-blur-xl">
                      <div className="text-base text-gray-200 mb-4 font-light">Bộ nhớ lưu trữ (trình duyệt)</div>
                      <div className="space-y-2 text-sm">
                         <div className="flex justify-between text-gray-400"><span>Tệp & thư mục</span><span>{(storageInfo.files / 1024).toFixed(1)} KB</span></div>
                         <div className="flex justify-between text-gray-400"><span>Ghi chú</span><span>{(storageInfo.notes / 1024).toFixed(1)} KB</span></div>
                         <div className="flex justify-between text-white font-medium pt-2 border-t border-white/10"><span>Tổng</span><span>{(storageInfo.total / 1024).toFixed(1)} KB</span></div>
                      </div>
                      <div className="flex gap-3 mt-5">
                         <button onClick={() => resetAppData('webos_files_v2', 'Tệp')} className="flex-1 py-2 rounded-lg text-xs text-red-400 border border-red-400/20 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"><Trash2 size={14}/> Xóa dữ liệu Tệp</button>
                         <button onClick={() => resetAppData('webos_notes', 'Ghi chú')} className="flex-1 py-2 rounded-lg text-xs text-red-400 border border-red-400/20 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"><Trash2 size={14}/> Xóa dữ liệu Ghi chú</button>
                      </div>
                   </div>
                </div>
             </div>
          )}
          {activeTab === 'personal' && (
             <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <h2 className="text-3xl font-light text-white mb-8 tracking-tight">Cá nhân hóa</h2>
                <div className="space-y-6 max-w-2xl">
                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 backdrop-blur-xl">
                      <div className="text-base text-gray-200 mb-5 font-light">Hình nền Desktop</div>
                      <div className="grid grid-cols-2 gap-5">
                         <div 
                           onClick={() => setBgType('image')}
                           className={`aspect-video rounded-xl bg-gray-800 border-[1.5px] overflow-hidden relative cursor-pointer ${bgType === 'image' ? 'border-blue-500 ring-4 ring-blue-500/20' : 'border-white/10 hover:border-white/30'} transition-all`}
                         >
                           <img src="https://png.pngtree.com/thumb_back/fw800/background/20251013/pngtree-aurora-borealis-glowing-above-snowy-mountains-at-night-creating-a-breathtaking-image_19843798.webp" className="w-full h-full object-cover" />
                           {bgType === 'image' && <div className="absolute bottom-2 right-2 bg-blue-500 text-white p-1 rounded-full"><Check size={12} strokeWidth={3} /></div>}
                         </div>
                         <div 
                           onClick={() => setBgType('shader')}
                           className={`aspect-video rounded-xl bg-gray-800 border-[1.5px] overflow-hidden relative cursor-pointer flex items-center justify-center ${bgType === 'shader' ? 'border-blue-500 ring-4 ring-blue-500/20' : 'border-white/10 hover:border-white/30'} transition-all`}
                         >
                            <div className="w-full h-full bg-gradient-to-br from-teal-900 to-blue-900 absolute inset-0 opacity-50"></div>
                            <span className="relative z-10 font-medium text-white shadow-md">Hiệu ứng nước</span>
                            {bgType === 'shader' && <div className="absolute bottom-2 right-2 z-10 bg-blue-500 text-white p-1 rounded-full"><Check size={12} strokeWidth={3} /></div>}
                         </div>
                      </div>
                   </div>
                      
                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 flex items-center justify-between backdrop-blur-xl">
                      <div>
                         <div className="text-base text-gray-200 font-light">Hiệu ứng kính (Glassmorphism)</div>
                         <div className="text-xs text-gray-500 mt-1">Bật hiệu ứng làm mờ và tản xạ cho cửa sổ</div>
                      </div>
                      <div onClick={() => setGlassEnabled(!glassEnabled)} className={`w-12 h-6 rounded-full relative cursor-pointer shadow-inner shadow-black/50 transition-colors ${glassEnabled ? 'bg-blue-500' : 'bg-gray-700'}`}>
                         <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-all ${glassEnabled ? 'right-1' : 'left-1'}`}></div>
                      </div>
                   </div>

                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 backdrop-blur-xl">
                      <div className="text-base text-gray-200 mb-4 font-light">Màu nhấn (Accent Color)</div>
                      <div className="flex items-center gap-3 flex-wrap">
                         {ACCENT_PRESETS.map(c => (
                           <div key={c} onClick={() => setAccentColor(c)} className="w-9 h-9 rounded-full cursor-pointer border-2 transition-all flex items-center justify-center" style={{ backgroundColor: c, borderColor: accentColor === c ? 'white' : 'transparent' }}>
                              {accentColor === c && <Check size={14} className="text-white" strokeWidth={3}/>}
                           </div>
                         ))}
                         <input type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)} className="w-9 h-9 rounded-full cursor-pointer bg-transparent border-none" title="Màu tùy chỉnh" />
                      </div>
                   </div>
                </div>
             </div>
          )}
          {activeTab === 'network' && (
             <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <h2 className="text-3xl font-light text-white mb-8 tracking-tight">Mạng & Internet</h2>
                <div className="space-y-6 max-w-2xl">
                   <div className="bg-black/20 border-[0.5px] border-white/10 rounded-2xl p-6 flex items-center justify-between backdrop-blur-xl">
                      <div className="flex items-center gap-4">
                         <div className="p-3 bg-blue-500/20 rounded-full text-blue-400">
                            <Wifi size={24} />
                         </div>
                         <div>
                            <div className="text-base text-gray-200 font-medium">Wi-Fi Đã kết nối</div>
                            <div className="text-sm text-gray-500">Mạng gia đình 5GHz</div>
                         </div>
                      </div>
                      <div className="text-sm text-blue-400 cursor-pointer hover:underline">Đổi mạng</div>
                   </div>
                </div>
             </div>
          )}
          {activeTab === 'about' && (
             <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <h2 className="text-3xl font-light text-white mb-8 tracking-tight">Giới thiệu</h2>
                <div className="space-y-6 max-w-2xl text-center pt-10">
                   <div className="w-32 h-32 mx-auto bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-[2rem] p-[1px] shadow-2xl mb-6">
                      <div className="w-full h-full bg-black/50 backdrop-blur-sm rounded-[2rem] flex items-center justify-center">
                         <span className="text-4xl font-light text-white drop-shadow-md tracking-widest">OS</span>
                      </div>
                   </div>
                   <div className="text-3xl font-light text-white">WebOS v1.0.0</div>
                   <div className="text-gray-400 mt-2">Hệ điều hành trên nền trình duyệt.<br/>Tối ưu hóa, mượt mà và trực quan.</div>
                </div>
             </div>
          )}
       </div>
    </div>
  )
}

// App Types & Registry
type AppData = {
  id: string;
  title: string;
  icon: React.ReactNode;
};

const APP_REGISTRY: AppData[] = [
  { id: 'files', title: 'Tệp', icon: <Folder size={32} strokeWidth={1} /> },
  { id: 'notes', title: 'Ghi chú', icon: <FileText size={32} strokeWidth={1} /> },
  { id: 'settings', title: 'Cài đặt', icon: <Settings size={32} strokeWidth={1} /> },
  { id: 'notepad', title: 'Notepad', icon: <FileText size={32} strokeWidth={1} /> },
  { id: 'viewer', title: 'Viewer', icon: <ImageIcon size={32} strokeWidth={1} /> },
  { id: 'terminal', title: 'Terminal', icon: <Terminal size={32} strokeWidth={1} /> },
  { id: 'browser', title: 'Browser', icon: <Globe size={32} strokeWidth={1} /> },
];

type AppWindow = AppData & {
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  initialData?: any;
};

export default function WebOS() {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(new Date());
  const [manualDate, setManualDate] = useState<Date | null>(null);
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [appSearch, setAppSearch] = useState('');
  const [menuApps, setMenuApps] = useState<AppData[]>(APP_REGISTRY);
  const [isEditingTime, setIsEditingTime] = useState(false);

  const refreshMenuApps = () => {
    try {
      const saved = localStorage.getItem('webos_files_v2');
      if (!saved) { setMenuApps(APP_REGISTRY); return; }
      const files = JSON.parse(saved);
      const links = files.filter((f: any) => f.parent === '/system/Menu' && f.type === 'shortcut');
      const apps = links
        .map((l: any) => APP_REGISTRY.find(a => a.id === l.appId))
        .filter(Boolean) as AppData[];
      setMenuApps(apps.length > 0 ? apps : APP_REGISTRY);
    } catch (e) {
      setMenuApps(APP_REGISTRY);
    }
  };

  const [editDateStr, setEditDateStr] = useState('');
  const [editTimeStr, setEditTimeStr] = useState('');

  const [windows, setWindows] = useState<AppWindow[]>([]);
  const [maxZIndex, setMaxZIndex] = useState(100);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  
  const [isDockExpanded, setIsDockExpanded] = useState(false);

  // System Settings State
  const [bgType, setBgType] = useState<'shader'|'image'>('shader');
  const [glassEnabled, setGlassEnabled] = useState(true);
  const [accentColor, setAccentColor] = useState('#3b82f6');
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(75);
  const [clock24h, setClock24h] = useState(true);

  // Global glass classes based on settings
  const glassClasses = glassEnabled 
    ? "bg-black/30 backdrop-blur-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-[0.5px] border-white/10" 
    : "bg-gray-900 shadow-2xl border-[0.5px] border-white/10";

  const glassClassesMenu = glassEnabled 
    ? "bg-black/20 backdrop-blur-3xl shadow-2xl border-[0.5px] border-white/10" 
    : "bg-gray-900 shadow-2xl border-[0.5px] border-white/10";

  // Start real-time clock and mount flag
  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    // Load settings
    const savedBgType = localStorage.getItem('webos_bgType');
    if (savedBgType === 'shader' || savedBgType === 'image') setBgType(savedBgType);
    
    const savedGlass = localStorage.getItem('webos_glassEnabled');
    if (savedGlass !== null) setGlassEnabled(savedGlass === 'true');

    const savedAccent = localStorage.getItem('webos_accentColor');
    if (savedAccent) setAccentColor(savedAccent);
    const savedBrightness = localStorage.getItem('webos_brightness');
    if (savedBrightness) setBrightness(Number(savedBrightness));
    const savedVolume = localStorage.getItem('webos_volume');
    if (savedVolume) setVolume(Number(savedVolume));
    const savedClock24h = localStorage.getItem('webos_clock24h');
    if (savedClock24h !== null) setClock24h(savedClock24h === 'true');

    // Load windows
    const savedWindows = localStorage.getItem('webos_windows');
    if (savedWindows) {
      try {
        const parsed = JSON.parse(savedWindows);
        const restoredWindows = parsed.map((w: any) => {
          const registryData = APP_REGISTRY.find(a => a.id === w.id);
          return { ...w, icon: registryData?.icon };
        });
        setWindows(restoredWindows);
        const maxZ = restoredWindows.reduce((max: number, w: AppWindow) => Math.max(max, w.zIndex), 100);
        setMaxZIndex(maxZ);
        
        const savedActive = localStorage.getItem('webos_activeWindowId');
        if (savedActive) setActiveWindowId(savedActive);
      } catch (e) {}
    }

    return () => clearInterval(timer);
  }, []);

  // Save settings
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('webos_bgType', bgType);
      localStorage.setItem('webos_glassEnabled', String(glassEnabled));
      localStorage.setItem('webos_accentColor', accentColor);
      localStorage.setItem('webos_brightness', String(brightness));
      localStorage.setItem('webos_volume', String(volume));
      localStorage.setItem('webos_clock24h', String(clock24h));
    }
  }, [bgType, glassEnabled, accentColor, brightness, volume, clock24h, mounted]);

  // Save windows state
  useEffect(() => {
    if (mounted) {
      const windowsToSave = windows.map(({ icon, ...rest }) => rest);
      localStorage.setItem('webos_windows', JSON.stringify(windowsToSave));
      if (activeWindowId) {
        localStorage.setItem('webos_activeWindowId', activeWindowId);
      } else {
        localStorage.removeItem('webos_activeWindowId');
      }
    }
  }, [windows, activeWindowId, mounted]);

  // Keyboard shortcut to toggle app menu (press 'm')
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'm') {
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          setIsMenuOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Window Management
  const openApp = (appData: AppData, initialData?: any) => {
    const existingWindow = windows.find(w => w.id === appData.id);
    if (existingWindow) {
      updateWindow(appData.id, { isMinimized: false, initialData: initialData !== undefined ? initialData : existingWindow.initialData });
      bringToFront(appData.id);
    } else {
      const newZIndex = maxZIndex + 1;
      setWindows(prev => [...prev, {
        ...appData,
        initialData,
        x: 100 + prev.length * 40,
        y: 100 + prev.length * 40,
        width: 800,
        height: 550,
        zIndex: newZIndex,
        isMinimized: false,
        isMaximized: false,
      }]);
      setMaxZIndex(newZIndex);
      setActiveWindowId(appData.id);
    }
    setIsMenuOpen(false);
  };

  const closeWindow = (id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) setActiveWindowId(null);
  };

  const toggleApp = (id: string) => {
    const isAppOpen = windows.some(w => w.id === id);
    if (isAppOpen) {
      const window = windows.find(w => w.id === id);
      if (window?.isMinimized) {
        updateWindow(id, { isMinimized: false });
      }
      bringToFront(id);
    } else {
      const app = APP_REGISTRY.find(a => a.id === id);
      if (app) openApp(app);
    }
  };

  const updateWindow = (id: string, updates: Partial<AppWindow>) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w));
  };

  const bringToFront = (id: string) => {
    const newZIndex = maxZIndex + 1;
    setMaxZIndex(newZIndex);
    setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: newZIndex } : w));
    setActiveWindowId(id);
  };

  const activeApp = windows.find(w => w.id === activeWindowId) || (windows.length > 0 ? windows[windows.length - 1] : null);

  // Time formatting
  const displayDate = manualDate || now;
  const timeString = displayDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: !clock24h });
  const dateString = displayDate.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const handleOpenEdit = () => {
    const yyyy = displayDate.getFullYear();
    const mm = String(displayDate.getMonth() + 1).padStart(2, '0');
    const dd = String(displayDate.getDate()).padStart(2, '0');
    setEditDateStr(`${yyyy}-${mm}-${dd}`);
    const hh = String(displayDate.getHours()).padStart(2, '0');
    const min = String(displayDate.getMinutes()).padStart(2, '0');
    setEditTimeStr(`${hh}:${min}`);
    setIsEditingTime(true);
  };

  const handleSaveTime = () => {
    if (editDateStr && editTimeStr) {
      setManualDate(new Date(`${editDateStr}T${editTimeStr}`));
    }
    setIsEditingTime(false);
  };

  if (!mounted) return null;

  return (
    <main 
      className="relative w-screen h-screen overflow-hidden bg-black text-white selection:bg-white/30 font-sans font-light"
      style={{ filter: `brightness(${brightness}%)`, '--accent-color': accentColor } as React.CSSProperties}
    >
      {/* Background */}
      {bgType === 'shader' ? (
         <ShaderBackground />
      ) : (
         <Image
            src="https://png.pngtree.com/thumb_back/fw800/background/20251013/pngtree-aurora-borealis-glowing-above-snowy-mountains-at-night-creating-a-breathtaking-image_19843798.webp"
            alt="Desktop Background"
            fill
            className="object-cover z-0 pointer-events-none"
            priority
            referrerPolicy="no-referrer"
         />
      )}

      {/* Clock Widget */}
      <div className="absolute top-6 right-6 z-[60]">
        {!isEditingTime ? (
          <button
            onClick={handleOpenEdit}
            className={`flex flex-col items-end gap-0.5 px-6 py-4 rounded-2xl hover:bg-black/30 transition-all active:scale-95 group cursor-pointer text-right min-w-[200px] ${glassClassesMenu}`}
          >
            <div className="text-5xl font-extralight tracking-tight drop-shadow-md">{timeString}</div>
            <div className="text-sm font-light text-gray-300 group-hover:text-white transition-colors drop-shadow-md mt-1">
              {dateString}
            </div>
          </button>
        ) : (
          <div className={`flex flex-col gap-4 px-5 py-5 rounded-2xl w-72 animate-in fade-in zoom-in-95 duration-200 ${glassClassesMenu}`}>
            <div className="flex items-center gap-2 text-gray-200 border-b border-white/10 pb-2">
              <Clock size={18} />
              <span className="text-sm font-light">Chỉnh sửa thời gian</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-light text-gray-300 uppercase tracking-wider pl-1">Ngày</label>
              <input 
                type="date" 
                value={editDateStr}
                onChange={(e) => setEditDateStr(e.target.value)}
                className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-white/30 text-white w-full color-scheme-dark font-light"
                style={{ colorScheme: 'dark' }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-light text-gray-300 uppercase tracking-wider pl-1">Giờ</label>
              <input 
                type="time" 
                value={editTimeStr}
                onChange={(e) => setEditTimeStr(e.target.value)}
                className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-white/30 text-white w-full color-scheme-dark font-light"
                style={{ colorScheme: 'dark' }}
              />
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <button 
                onClick={() => { setManualDate(null); setIsEditingTime(false); }}
                className="px-3 py-2 rounded-lg text-xs font-light text-gray-300 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
              >
                Tự động
              </button>
              <div className="flex-1" />
              <button 
                onClick={() => setIsEditingTime(false)}
                className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
              <button 
                onClick={handleSaveTime}
                className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors border border-white/20"
              >
                <Check size={18} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* App Windows */}
      {windows.map((app) => (
        <DraggableWindow 
          key={app.id} 
          app={app} 
          updateApp={(updates) => updateWindow(app.id, updates)}
          closeApp={() => closeWindow(app.id)}
          bringToFront={() => bringToFront(app.id)}
          openApp={openApp}
          glassClasses={glassClasses}
          bgType={bgType}
          setBgType={setBgType}
          glassEnabled={glassEnabled}
          setGlassEnabled={setGlassEnabled}
          accentColor={accentColor}
          setAccentColor={setAccentColor}
          brightness={brightness}
          setBrightness={setBrightness}
          volume={volume}
          setVolume={setVolume}
          clock24h={clock24h}
          setClock24h={setClock24h}
        />
      ))}

      {/* Dock (Bottom Left) - floating round dock */}
      <div 
        className="absolute bottom-6 left-6 z-[70] flex items-end gap-2"
        onMouseEnter={() => setIsDockExpanded(true)}
        onMouseLeave={() => setIsDockExpanded(false)}
      >
        <div 
          onClick={() => { refreshMenuApps(); setIsMenuOpen(true); }}
          className={`flex items-center transition-all duration-300 overflow-hidden cursor-pointer ${glassClassesMenu} ${isDockExpanded ? 'rounded-2xl p-2 gap-2 min-w-[64px]' : 'rounded-full w-14 h-14 justify-center hover:bg-white/10'}`}
        >
          {!isDockExpanded && (
            <div className="text-white drop-shadow-md animate-in fade-in duration-300 flex items-center justify-center w-full h-full [&>svg]:w-6 [&>svg]:h-6 [&>svg]:stroke-[1.5px]">
              <LayoutGrid size={24} strokeWidth={1} />
            </div>
          )}

          {isDockExpanded && windows.length === 0 && (
            <span className="text-sm text-gray-400 whitespace-nowrap px-4 py-2 animate-in fade-in duration-300">Chưa mở ứng dụng</span>
          )}

          {isDockExpanded && windows.map(app => (
            <div 
              key={app.id}
              onClick={(e) => { 
                e.stopPropagation(); 
                updateWindow(app.id, { isMinimized: false }); 
                bringToFront(app.id); 
                setIsDockExpanded(false);
              }}
              className={`p-3 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-center animate-in fade-in zoom-in-95 duration-300 [&>svg]:w-6 [&>svg]:h-6 [&>svg]:stroke-[1px] relative ${app.id === activeWindowId && !app.isMinimized ? 'bg-white/10 shadow-inner' : ''}`}
              title={app.title}
            >
              {app.icon}
              {app.isMinimized && <div className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-blue-400"></div>}
            </div>
          ))}
        </div>
      </div>

      {/* Clock (top right) */}
      <div className="absolute top-6 right-6 z-[70] text-right text-white drop-shadow-md">
        <div className="flex items-center justify-end gap-3 text-gray-300 mb-1">
          <Wifi size={14} strokeWidth={2}/>
          <Battery size={14} strokeWidth={2}/>
        </div>
        <div className="text-sm font-light">{timeString}</div>
        <div className="text-xs text-gray-400">{displayDate.toLocaleDateString('vi-VN')}</div>
      </div>

      {/* App Menu */}
      {isMenuOpen && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[80] w-full max-w-3xl px-4 flex flex-col gap-4">
          <div className={`relative group rounded-2xl animate-in slide-in-from-top-[20vh] fade-in duration-500 ${glassClassesMenu}`}>
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-white transition-colors" size={20} strokeWidth={1.5} />
            <input
              type="text"
              autoFocus
              placeholder="Tìm kiếm ứng dụng..."
              className="w-full bg-transparent py-4 pl-14 pr-5 text-white placeholder-gray-400 focus:outline-none text-base font-light"
              value={appSearch}
              onChange={e => setAppSearch(e.target.value)}
            />
          </div>

          {windows.length > 0 && (
            <div className={`rounded-2xl p-4 animate-in slide-in-from-top-[20vh] fade-in duration-500 ${glassClassesMenu}`}>
              <div className="text-xs text-gray-400 uppercase tracking-widest mb-3 px-1">Đang chạy ({windows.length})</div>
              <div className="flex flex-wrap gap-3">
                {windows.map(w => (
                  <div
                    key={`running-${w.id}`}
                    onClick={() => { updateWindow(w.id, { isMinimized: false }); bringToFront(w.id); setIsMenuOpen(false); }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-colors border-[0.5px] ${w.id === activeWindowId && !w.isMinimized ? 'bg-white/10 border-white/10' : 'hover:bg-white/5 border-transparent'}`}
                  >
                    <div className="[&>svg]:w-4 [&>svg]:h-4 [&>svg]:stroke-[1.5px] text-gray-300">{w.icon}</div>
                    <span className="text-sm text-gray-200">{w.title}</span>
                    {w.isMinimized && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 ml-1"></span>}
                    <button onClick={(e) => { e.stopPropagation(); closeWindow(w.id); }} className="ml-1 p-0.5 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-md">
                      <X size={12}/>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`rounded-3xl p-8 min-h-[300px] flex flex-wrap content-start justify-center gap-8 animate-in slide-in-from-top-[20vh] fade-in duration-500 delay-75 ${glassClassesMenu}`}>
            {menuApps.filter(app => app.title.toLowerCase().includes(appSearch.toLowerCase())).map(app => (
              <div 
                key={app.id}
                onClick={() => { openApp(app); setIsMenuOpen(false); }}
                className="flex flex-col items-center gap-4 p-5 rounded-2xl hover:bg-white/5 cursor-pointer transition-all active:scale-95 w-32 group border-[0.5px] border-transparent hover:border-white/5"
              >
                <div className="text-gray-300 drop-shadow-xl group-hover:text-white transition-colors [&>svg]:w-10 [&>svg]:h-10 [&>svg]:stroke-[1px]">{app.icon}</div>
                <span className="text-sm font-light text-gray-300 drop-shadow-md text-center group-hover:text-white transition-colors">{app.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </main>
  );
}

// Draggable Window Component
function DraggableWindow({ 
  app, 
  updateApp, 
  closeApp, 
  bringToFront,
  openApp,
  glassClasses,
  bgType,
  setBgType,
  glassEnabled,
  setGlassEnabled,
  accentColor,
  setAccentColor,
  brightness,
  setBrightness,
  volume,
  setVolume,
  clock24h,
  setClock24h
}: { 
  app: AppWindow, 
  updateApp: (updates: Partial<AppWindow>) => void, 
  closeApp: () => void, 
  bringToFront: () => void,
  openApp: (app: AppData, initialData?: any) => void,
  glassClasses: string,
  bgType: 'shader'|'image',
  setBgType: (val: 'shader'|'image') => void,
  glassEnabled: boolean,
  setGlassEnabled: (val: boolean) => void,
  accentColor: string,
  setAccentColor: (val: string) => void,
  brightness: number,
  setBrightness: (val: number) => void,
  volume: number,
  setVolume: (val: number) => void,
  clock24h: boolean,
  setClock24h: (val: boolean) => void
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    bringToFront();
    if ((e.target as HTMLElement).closest('.window-controls') || app.isMaximized) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - app.x,
      y: e.clientY - app.y,
    });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || app.isMaximized) return;
    updateApp({
      x: e.clientX - dragOffset.x,
      y: e.clientY - dragOffset.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  if (app.isMinimized) return null;

  return (
    <div
      className={`absolute flex flex-col overflow-hidden transition-[border-radius,width,height,opacity] duration-200 animate-in fade-in zoom-in-95 ${glassClasses} ${app.isMaximized ? 'inset-0 rounded-none border-none' : 'rounded-2xl'}`}
      style={!app.isMaximized ? { left: app.x, top: app.y, width: app.width, height: app.height, zIndex: app.zIndex } : { zIndex: app.zIndex, left: 0, top: 0, width: '100%', height: '100%' }}
      onPointerDown={bringToFront}
    >
      {/* Title Bar */}
      <div
        className={`flex items-center justify-between px-4 py-3 border-b border-white/5 select-none bg-gradient-to-b from-white/10 to-transparent ${!app.isMaximized ? 'cursor-move' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={() => updateApp({ isMaximized: !app.isMaximized })}
      >
        <div className="flex items-center gap-2 text-gray-200 drop-shadow-md">
          {app.icon && <div className="w-4 h-4 [&>svg]:w-full [&>svg]:h-full [&>svg]:stroke-[1.5px]">{app.icon}</div>}
          <span className="text-sm font-light tracking-wide">{app.title}</span>
        </div>
        <div className="flex items-center gap-3 window-controls">
          <button onClick={() => updateApp({ isMinimized: true })} className="p-1 text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"><Minus size={14} strokeWidth={2} /></button>
          <button onClick={() => updateApp({ isMaximized: !app.isMaximized })} className="p-1 text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"><Square size={12} strokeWidth={2} /></button>
          <button onClick={closeApp} className="p-1 text-gray-400 hover:text-white hover:bg-red-500 rounded-md transition-colors"><X size={16} strokeWidth={2} /></button>
        </div>
      </div>
      
      {/* Window Content */}
      <div className="flex-1 overflow-hidden bg-transparent">
        {app.id === 'files' && <FilesApp openApp={openApp} />}
        {app.id === 'notes' && <NotesApp initialData={app.initialData} />}
        {app.id === 'notepad' && <NotepadApp initialData={app.initialData} />}
        {app.id === 'viewer' && <ViewerApp initialData={app.initialData} />}
        {app.id === 'terminal' && <TerminalApp openApp={openApp} closeApp={closeApp} />}
        {app.id === 'browser' && <BrowserApp />}
        {app.id === 'settings' && <SettingsApp 
          bgType={bgType} setBgType={setBgType} 
          glassEnabled={glassEnabled} setGlassEnabled={setGlassEnabled}
          accentColor={accentColor} setAccentColor={setAccentColor}
          brightness={brightness} setBrightness={setBrightness}
          volume={volume} setVolume={setVolume}
          clock24h={clock24h} setClock24h={setClock24h}
        />}
      </div>
    </div>
  );
}
