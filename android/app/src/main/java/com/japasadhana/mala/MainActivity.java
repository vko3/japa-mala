package com.japasadhana.mala;

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(MalaPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Letters follow the size chosen in the phone's settings, up to one and a half times. Above that the mala and its buttons no longer fit. */
    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebSettings s = getBridge().getWebView().getSettings();
            int z = Math.min(150, Math.round(getResources().getConfiguration().fontScale * 100));
            if (s.getTextZoom() != z) s.setTextZoom(z);
        }
    }
}
