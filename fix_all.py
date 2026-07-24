import re

with open('app/layout.tsx', 'r') as f:
    content = f.read()
content = content.replace("import { Html, Head, Main, NextScript } from 'next/document';", "")
content = content.replace("<Html", "<html")
content = content.replace("</Html>", "</html>")
with open('app/layout.tsx', 'w') as f:
    f.write(content)

