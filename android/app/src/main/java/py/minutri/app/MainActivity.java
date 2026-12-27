package py.minutri.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridge.class); // widget de la pantalla del celular
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
