package test.bare;
// The smallest app that shows a page: used by person.mjs (part start) to tell what the phone does to every such app from what it does to ours
public class Main extends android.app.Activity {
  protected void onCreate(android.os.Bundle b) { super.onCreate(b); android.webkit.WebView w = new android.webkit.WebView(this); w.loadDataWithBaseURL(null, "<p>hello</p>", "text/html", "utf-8", null); setContentView(w); }
}
