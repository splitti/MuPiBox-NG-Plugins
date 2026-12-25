#!/usr/bin/env python3
"""Build the nine independently reviewed community app release packages."""
import hashlib,json
from pathlib import Path
from mupiapp import pack,validate_package
ROOT=Path(__file__).resolve().parents[1]
APPS={
 'Buecherkiste':'buecherkiste', 'five-buttons':'phoniebox-emulator',
 'fotospass':'fotospass', 'countdown':'wie-lange-noch',
 'mupi-wochenplan':'mupi-wochenplan', 'mupi-escape':'mupi-escape',
 'mupi-party':'mupi-party', 'mupi-rechenspass':'mupi-rechenspass',
 'mupi-mathe-mission':'mupi-mathe-mission',
}
def main():
 target=ROOT/'dist/community-release';target.mkdir(parents=True,exist_ok=True)
 canonical=(ROOT/'sdk/mupibox-sdk.js').read_text(encoding='utf-8')
 results=[]
 for folder,asset in APPS.items():
  source=ROOT/'examples'/folder;manifest=json.loads((source/'manifest.json').read_text(encoding='utf-8'))
  if (source/'mupibox-sdk.js').read_text(encoding='utf-8')!=canonical:raise ValueError('SDK mismatch: '+folder)
  path=target/(asset+'.mupiapp')
  excluded=[p.relative_to(source).as_posix() for p in source.rglob('*.md')]
  pack(source,path,excluded);actual=validate_package(path)
  if actual!=manifest:raise ValueError('Manifest mismatch: '+folder)
  if path.stat().st_size>=25_000_000:raise ValueError('Package exceeds 25 MB: '+folder)
  results.append({'id':manifest['id'],'name':manifest['name'],'version':manifest['version'],'category':manifest['category'],'storeCategory':manifest['storeCategory'],'asset':path.name,'size':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
  print('OK',manifest['name'],manifest['version'],path.stat().st_size,'bytes',flush=True)
 (target/'packages.json').write_text(json.dumps({'packages':results},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if __name__=='__main__':main()
