// === MOUNT ===
// Previously the whole app was visually counter-rotated back to portrait
// whenever the device was in landscape, so the layout never had to cope
// with a landscape shape. The app now lays out responsively in either
// orientation (see computeAW() and the app-shell sizing in App()), so it
// mounts directly and simply renders in whatever orientation the device is
// actually in.
createRoot(document.getElementById("root")).render(t(App,{}));
