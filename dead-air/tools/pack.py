"""Turn chars/*.bin and anim/motion.bin into .data.json files that any static host serves. Run in the game folder."""
import base64,glob,json
for f in glob.glob('chars/*.bin')+glob.glob('anim/*.bin'):
    json.dump({'data':base64.b64encode(open(f,'rb').read()).decode()},open(f[:-4]+'.data.json','w'))
