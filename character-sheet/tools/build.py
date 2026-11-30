"""Bundle src/index.template.html and the files it includes into one HTML file.

    python3 tools/build.py            -> dist/CharacterSheet.html

Each {{INCLUDE path}} in the template is replaced by that file's contents.
"""
import re,sys,os
src=sys.argv[1] if len(sys.argv)>1 else 'src'
out=sys.argv[2] if len(sys.argv)>2 else 'dist/CharacterSheet.html'
t=open(f'{src}/index.template.html',encoding='utf-8').read()
def inc(m):
    p=os.path.join(src,m.group(1))
    body=open(p,encoding='utf-8',newline='').read()
    if re.search(r'</script',body,re.I) and p.endswith(('.js','.json')):
        raise SystemExit(f'{p} contains a closing script tag; escape it as <\\/script')
    return body
html=re.sub(r'\{\{INCLUDE ([^}]+)\}\}',inc,t)
os.makedirs(os.path.dirname(out) or '.',exist_ok=True)
open(out,'w',encoding='utf-8',newline='').write(html)
print(out,len(html.encode()),'bytes')
