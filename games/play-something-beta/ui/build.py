#!/usr/bin/env python3
"""Writes look.css from look.src.css. @H is the home page, @G a game, @B both; every rule is made strong enough to win over the older sheets."""
import re
from pathlib import Path
here = Path(__file__).resolve().parent
s = re.sub(r'/\*.*?\*/', '', (here / 'look.src.css').read_text('utf-8'), flags=re.S)
x = ':not(#_)' * 5
def strong(m):
    head, body = m[1], m[2]
    if head.strip().startswith('@') and not re.match(r'\s*@[HGB]\b', head):
        return m[0]
    decl = [d.strip() for d in re.split(r';(?![^()]*\))', body) if d.strip()]
    return head + '{' + ';'.join(d if d.endswith('!important') else d + '!important' for d in decl) + '}'
s = re.sub(r'([^{}]+)\{([^{}]*)\}', strong, s)
s = re.sub(r'@H\b', 'html.ps2' + x, s)
s = re.sub(r'@G\b', 'html.gxm' + x, s)
s = re.sub(r'@B\b', ':is(html.ps2,html.gxm)' + x, s)
s = re.sub(r'\s*\n\s*', '\n', s).strip()
(here / 'look.css').write_text('/* Made by build.py from look.src.css. Produced by Jack Orville Rose Jr */\n' + s + '\n', 'utf-8')
print(len(s))
