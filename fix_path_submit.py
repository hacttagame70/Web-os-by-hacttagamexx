import sys
import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Make sure path submit goes exactly where it needs to
content = content.replace(
    "const handlePathSubmit = (e: React.KeyboardEvent) => {",
    """const handlePathSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
  // DUMMY TO REPLACE"""
)
# We will clean up the old one
content = re.sub(r'// DUMMY TO REPLACE[\s\S]*?if \(!p\.startsWith\([^}]*setIsEditingPath\(false\);\s*\}\s*\};', '', content)

with open('app/page.tsx', 'w') as f:
    f.write(content)
print("Fixed path submit.")
