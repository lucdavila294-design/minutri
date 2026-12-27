package py.minutri.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente JS → widget: la app llama NutriWidget.refresh() después de guardar el resumen del día. */
@CapacitorPlugin(name = "NutriWidget")
public class WidgetBridge extends Plugin {

    @PluginMethod
    public void refresh(PluginCall call) {
        NutriWidget.updateAll(getContext());
        call.resolve();
    }
}
