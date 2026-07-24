import re

with open('app/page.tsx', 'r') as f:
    content = f.read()

# Wait, it added it twice. Let's remove the second one.
content = re.sub(r'\{\/\* Bottom Taskbar \*\/\}.*?(?=\{\/\* Bottom Taskbar \*\/\})', '', content, flags=re.DOTALL)


with open('app/page.tsx', 'w') as f:
    f.write(content)

