#!/bin/bash
# Startet das nachgestellte Handy für tests/app.mjs (nur bei GitHub, siehe .github/workflows/android.yml).
# emulator.sh start   Handy anlegen und warten, bis Android bereit ist
# emulator.sh pruefen Die App durchspielen. Ist das nachgestellte Handy danach tot („device offline“), fängt alles
#                     mit einem neuen von vorn an, höchstens zweimal. Grün wird es nur, wenn ein ganzer Durchlauf ohne Fehler ist. Lebt das Handy noch,
#                     gibt es keinen zweiten Versuch. Ein FEHL kurz vor dem Absturz zählt nicht: Ein eingefrorenes Handy besteht keine Prüfung mehr
# GRAFIK legt fest, wer die Bilder des nachgestellten Handys rechnet (Dezember 2026 ausprobiert):
#   host                  Mesa (llvmpipe) auf einem unsichtbaren Bildschirm (Xvfb). Für Android 13 bis 15: Mit der eingebauten Grafik stürzt dort nach etwa einer Minute
#                         der ganze Emulator ab, sobald eine Seite viele Bilder auf einmal zeichnet („Failed to find ColorBuffer“)
#   swiftshader_indirect  die eingebaute Grafik. Für Android 17: Mit Mesa kommt die Prüfung dort nicht vom Fleck
WERK="$ANDROID_HOME/cmdline-tools/latest/bin"
starten() {
  sudo chmod 666 /dev/kvm && mkdir -p "$ANDROID_AVD_HOME"
  echo no | "$WERK/avdmanager" create avd --force -n handy -k "$ABBILD" -d pixel_6
  if [ "$GRAFIK" = host ]; then
    export DISPLAY=:7 LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe
    pgrep -x Xvfb > /dev/null || { Xvfb :7 -screen 0 1280x2400x24 > /dev/null 2>&1 & sleep 2; }
  fi
  nohup "$ANDROID_HOME/emulator/emulator" -avd handy -no-window -no-audio -no-boot-anim -no-snapshot -gpu "${GRAFIK:-swiftshader_indirect}" -cores 4 -memory 4096 > emulator.txt 2>&1 &
  local pid=$! t0=$SECONDS
  for _ in $(seq 240); do
    kill -0 $pid 2>/dev/null || break
    if [ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then echo "Android ist nach $((SECONDS - t0)) s bereit"; grep -a "Graphics Adapter" emulator.txt; adb shell input keyevent 82; return 0; fi
    sleep 1
  done
  tail -40 emulator.txt; return 1
}
lebt() { [ "$(timeout 20 adb get-state 2>/dev/null)" = device ] && timeout 20 adb shell true 2>/dev/null; }
case "$1" in
  start) starten;;
  pruefen)
    for n in 1 2 3; do
      node tests/app.mjs "${APK:-ArenaClash.apk}" && exit 0
      if lebt || [ $n = 3 ]; then exit 1; fi
      echo "Das nachgestellte Handy ist abgestürzt. Versuch $((n + 1)) mit einem neuen, alles von vorn."; tail -20 emulator.txt
      pkill -f qemu-system; sleep 6; timeout 20 adb kill-server; rm -rf "$ANDROID_AVD_HOME"
      starten || exit 1
    done;;
  *) echo "emulator.sh start | pruefen"; exit 2;;
esac
