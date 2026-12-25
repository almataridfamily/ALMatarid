"""حارس «محدِّد ميت» (fix13): كل #معرّف و.صنف يبحث عنه js/*.js يجب أن يوجد في index.html أو يُنشئه الكود.
خطأ Escape في وضع العرض العائلي كان من هذا النوع (#kiosk-overlay والطبقة بصنف لا بمعرّف).
التشغيل: python3 tools/check_selectors.py  — رمز الخروج 1 عند وجود محدِّد بلا عنصر."""
import re, glob, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
js = {p: open(p, encoding='utf-8').read() for p in glob.glob(os.path.join(root, 'js', '*.js'))}
alljs = '\n'.join(js.values()); corpus = html + '\n' + alljs
ids = set(re.findall(r'''\bid\s*=\s*\\?["']([A-Za-z0-9_-]+)''', corpus)) | set(re.findall(r'''\.id\s*=\s*['"`]([A-Za-z0-9_-]+)''', alljs))
dyn_pre = set(re.findall(r'''\bid\s*=\s*["']([A-Za-z0-9_-]+)\$\{''', corpus))
dyn_suf = set(re.findall(r'''\bid\s*=\s*["']\$\{[^}]+\}([A-Za-z0-9_-]+)["']''', corpus))
classes = set()
for m in re.findall(r'''class(?:Name)?\s*=\s*\\?["'`]([^"'`]*)''', corpus): classes |= set(re.findall(r'[A-Za-z_][\w-]*', m.split('${')[0])) | set(re.findall(r'[A-Za-z_][\w-]*', m))
for m in re.findall(r'''classList\.(?:add|toggle|remove)\(\s*['"]([^'"]+)['"]''', alljs): classes.add(m)
# fix46: النص لا يتجاوز علامته — «'#x-' + id» محدِّد مركّب لا يُفحص، وكان يُقرأ ممتداً إلى علامة لاحقة فيُنذر كذباً
sel_re = re.compile(r'''(\$|querySelector(?:All)?|getElementById|closest|matches)\(\s*(['"])((?:(?!\2).)+)\2\s*[,)]''')
def quoted_elsewhere(name, line):  # يُنشأ بدالة مساعدة: btn('btn-x', ...) أو ['#x', ...]
    return len(re.findall(r'''['"`]#?''' + re.escape(name) + r'''['"`]''', corpus)) > 1
bad = []
for p, src in js.items():
    for ln, line in enumerate(src.split('\n'), 1):
        for m in sel_re.finditer(line):
            fn, s = m.group(1), m.group(3)
            if '${' in s: continue
            toks = [('#', s)] if fn == 'getElementById' else [('#', x) for x in re.findall(r'#([A-Za-z_][\w-]*)', s)] + [('.', x) for x in re.findall(r'(?<![\w\])])\.([A-Za-z_][\w-]*)', s)]
            for k, n in toks:
                if k == '#' and (n in ids or any(n.startswith(d) for d in dyn_pre) or any(n.endswith(d) for d in dyn_suf) or quoted_elsewhere(n, line)): continue
                if k == '.' and n in classes: continue
                bad.append(f'{os.path.basename(p)}:{ln}: {k}{n}   ← {s[:70]}')
print('\n'.join(bad) if bad else 'لا محدِّدات ميتة')
sys.exit(1 if bad else 0)
