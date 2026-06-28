package com.schoolmanager.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  // Channel ID — bump the suffix if you ever need to change channel settings
  // (Android never lets you update an already-created channel in place)
  private static final String CHANNEL_ID = "school_manager_v2";

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    createNotificationChannel();
  }

  /**
   * Creates the notification channel for Android 8+.
   *
   * IMPORTANCE_HIGH  → makes a sound + shows a heads-up banner
   * Default sound    → uses the device's current notification ringtone
   *
   * NOTE: once a channel is registered Android ignores any subsequent
   * calls with the same ID, so we use a versioned ID (school_manager_v2)
   * and delete any stale v1 channel on first run.
   */
  private void createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationManager manager = getSystemService(NotificationManager.class);
      if (manager == null) return;

      // Remove the old low-importance channel if it still exists
      manager.deleteNotificationChannel("school_manager_default");

      NotificationChannel channel = new NotificationChannel(
        CHANNEL_ID,
        "School Manager",
        NotificationManager.IMPORTANCE_HIGH   // sound + vibration + heads-up banner
      );
      channel.setDescription("Reminders and alerts from School Manager");
      channel.enableVibration(true);

      // Use the device's default notification sound
      AudioAttributes audioAttributes = new AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .build();
      channel.setSound(
        android.provider.Settings.System.DEFAULT_NOTIFICATION_URI,
        audioAttributes
      );

      manager.createNotificationChannel(channel);
    }
  }
}
