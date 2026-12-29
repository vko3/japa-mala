"""Makes preview-out/ for the web preview: app/ as it is, plus preview/preview.js, which shows the phone's Settings page. Publish these files to the web artifact."""
import os, shutil
here = os.path.dirname(os.path.abspath(__file__)); out = here + '/preview-out'
shutil.rmtree(out, ignore_errors=True); shutil.copytree(here + '/app', out)
a = open(out + '/app.js').read().rstrip(); assert a.endswith('}')
open(out + '/app.js', 'w').write(a[:-1] + open(here + '/preview/preview.js').read() + '}\n'); print('preview-out ready') # app.js keeps its names inside one block, so the addition goes in there
