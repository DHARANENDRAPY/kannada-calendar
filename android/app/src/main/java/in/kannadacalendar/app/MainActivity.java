package in.kannadacalendar.app;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.LayerDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#991b1b"));
        window.setNavigationBarColor(Color.parseColor("#f4ece0"));

        WindowInsetsControllerCompat controller =
            new WindowInsetsControllerCompat(window, window.getDecorView());
        controller.setAppearanceLightStatusBars(false);
        controller.setAppearanceLightNavigationBars(true);

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(Color.parseColor("#f4ece0"));
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );

                // Top crimson band behind status bar + cream paper behind bottom nav bar
                ColorDrawable bottomCream = new ColorDrawable(Color.parseColor("#f4ece0"));
                ColorDrawable topCrimson = new ColorDrawable(Color.parseColor("#991b1b"));
                LayerDrawable bg = new LayerDrawable(new android.graphics.drawable.Drawable[] {
                    bottomCream,
                    topCrimson
                });
                bg.setLayerGravity(1, Gravity.TOP | Gravity.FILL_HORIZONTAL);
                bg.setLayerHeight(1, Math.max(insets.top, 1));
                v.setBackground(bg);

                v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
        }
    }
}
