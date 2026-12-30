"""Stop a build that contains a key, or a name that must not be published.

    python3 tools/check.py            checks dist/CharacterSheet.html

The names are kept as hashes, so this file does not give them away.
"""
import re,sys,hashlib
f=sys.argv[1] if len(sys.argv)>1 else 'dist/CharacterSheet.html'
t=open(f,encoding='utf-8').read();bad=[]
for name,rx in {'GitHub token':r'gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}','login key':r'eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.','secret key':r'sb_secret_\w+|sk-[A-Za-z0-9]{24,}|AKIA[A-Z0-9]{16}','private key':r'BEGIN [A-Z ]*PRIVATE KEY','database address':r'https://[a-z]{16,}\.supabase\.co'}.items():
    if re.search(rx,t): bad.append(name)
NO=set('05f0becfd603fd73 10ca798b0203b6d9 18cc82757de68c3a 1cb65175a7f6945e 2f34e754dd8cb223 4926879ff82bc963 4ad9eb9673101902 4d9ec3a45450d51f 6c3b1f2a78f320b8 80bef453e7246fbc 9ab0a6f615ddab5b 9bbdd9721a5436bc 9c41e1b0a85510c7 bb6b4f9bedf9ad75 bd1a2dad3d1a1dbd d47c40bea34483aa e3627d26bd9eb1c6 edc89b70697ddb40'.split())
for w in set(re.findall(r'[a-z]{4,}',t.lower())):
    if hashlib.sha256(w.encode()).hexdigest()[:16] in NO: bad.append('a name on the blocked list (starts with "'+w[:2]+'")')
if bad: sys.exit('Not fit to publish: '+', '.join(sorted(set(bad))))
print('clean')
