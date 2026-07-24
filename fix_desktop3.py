import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Make sure clicking on apps in the start menu works properly
content = content.replace(
    '''  const toggleApp = (id: string) => {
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
  };''',
    '''  const toggleApp = (id: string) => {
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
  };'''
)

with open('app/page.tsx', 'w') as f:
    f.write(content)

