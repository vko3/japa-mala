# Opens every page of Settings at once, for tests that are about something else and only need to reach a setting. test/settings.py goes the way a person does
from playwright.sync_api import Page
CSS='.grp[hidden],.stab[hidden]{display:block!important}#rtry>*{content-visibility:visible!important}'
JS="(()=>{const f=()=>{const s=document.createElement('style');s.textContent=%r;document.head.append(s);const d=document.querySelector('#rtry');if(d)d.open=true};document.head&&document.body?f():addEventListener('DOMContentLoaded',f)})()"%CSS
def wrap(n):
  o=getattr(Page,n)
  def f(self,*a,**k):r=o(self,*a,**k);self.evaluate(JS);return r
  setattr(Page,n,f)
for n in('goto','reload'):wrap(n)
