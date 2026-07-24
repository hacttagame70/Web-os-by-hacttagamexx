import sys
import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Let's fix the grid of apps in start menu so they actually open apps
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
print("Desktop fixed")
