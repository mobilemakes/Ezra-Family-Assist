import base64,json,sys,shutil
D='/home/user/Ezra-Family-Assist/dead-air/chars/'
for n in sys.argv[1:]:
    json.dump({'data':base64.b64encode(open(f'../game/chars/{n}.bin','rb').read()).decode()},open(D+n+'.data.json','w'))
    for e in('.json','.webp'): shutil.copy(f'../game/chars/{n}{e}',D+n+e)
