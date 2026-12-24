#!/bin/bash
# Startet das nachgestellte Handy für tests/app.mjs (nur bei GitHub, siehe .github/workflows/android.yml).
# emulator.sh start   Handy anlegen und warten, bis Android bereit ist
# emulator.sh pruefen Die App durchspielen. Stürzt dabei das nachgestellte Handy selbst ab (kommt mit Android 14 vor: Grafikfehler, danach „device offline“),
#                     fängt alles einmal von vorn an. Findet die Prüfung einen Fehler im Spiel, gibt es keinen zweiten Versuch
WERK="$ANDROID_HOME/cmdline-tools/latest/bin"
starten() {
  sudo chmod 666 /dev/kvm && mkdir -p "$ANDROID_AVD_HOME"
  echo no | "$WERK/avdmanager" create avd --force -n handy -k "$ABBILD" -d pixel_6
  nohup "$ANDROID_HOME/emulator/emulator" -avd handy -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -cores 4 -memory 4096 > emulator.txt 2>&1 &
  local pid=$! t0=$SECONDS
  for _ in $(seq 240); do
    kill -0 $pid 2>/dev/null || break
    if [ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then echo "Android ist nach $((SECONDS - t0)) s bereit"; adb shell input keyevent 82; return 0; fi
    sleep 1
  done
  tail -40 emulator.txt; return 1
}
lebt() { [ "$(timeout 20 adb get-state 2>/dev/null)" = device ] && timeout 20 adb shell true 2>/dev/null; }
case "$1" in
  start) starten;;
  pruefen)
    set -o pipefail; node tests/app.mjs ArenaClash.apk 2>&1 | tee app-1.txt && exit 0
    if grep -q '^FEHL' app-1.txt || lebt; then exit 1; fi
    echo "Das nachgestellte Handy ist abgestürzt, nicht das Spiel. Zweiter Versuch von vorn."; tail -20 emulator.txt
    pkill -f qemu-system; sleep 6; adb kill-server; rm -rf "$ANDROID_AVD_HOME"
    starten && node tests/app.mjs ArenaClash.apk;;
  *) echo "emulator.sh start | pruefen"; exit 2;;
esac
