// JavaScript for Automation. Only the system sampler sees the screen.
ObjC.import("AppKit");
function run() {
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  app.activateIgnoringOtherApps(true);
  const picker = $.NSColorSampler.alloc.init;
  let result;
  picker.showSamplerWithSelectionHandler(function (color) {
    result = "cancel";
    if (!color || color.isNil()) return;
    const rgb = color.colorUsingColorSpace($.NSColorSpace.sRGBColorSpace);
    if (!rgb || rgb.isNil()) { result = "error"; return; }
    const hex = x => ("0" + Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16)).slice(-2);
    result = "#" + hex(rgb.redComponent) + hex(rgb.greenComponent) + hex(rgb.blueComponent);
  });
  while (result === undefined) {
    $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(0.05));
  }
  return result;
}
