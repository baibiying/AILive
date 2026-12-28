import Cocoa
import WebKit

final class StageApp: NSObject, NSApplicationDelegate {
  var window: NSWindow?

  func applicationDidFinishLaunching(_ notification: Notification) {
    let screen = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
    let height = min(800, screen.height - 24)
    let width = (height * 9 / 16).rounded()
    let origin = NSPoint(
      x: screen.minX + 36,
      y: screen.maxY - height - 12
    )
    let rect = NSRect(origin: origin, size: NSSize(width: width, height: height))
    let window = NSWindow(
      contentRect: rect,
      styleMask: [.titled, .closable, .miniaturizable],
      backing: .buffered,
      defer: false
    )
    window.title = "猫火锅舞台"
    window.isOpaque = true
    window.backgroundColor = .black
    window.isMovableByWindowBackground = false
    window.level = .normal
    window.collectionBehavior = [.canJoinAllSpaces]
    window.isReleasedWhenClosed = true

    let config = WKWebViewConfiguration()
    config.mediaTypesRequiringUserActionForPlayback = []
    let web = WKWebView(frame: NSRect(origin: .zero, size: rect.size), configuration: config)
    web.autoresizingMask = [.width, .height]
    window.contentView = web
    if let url = URL(string: "http://127.0.0.1:5173/?stage=1&clean=1") {
      web.load(URLRequest(url: url))
    }

    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    self.window = window
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
    true
  }
}

let app = NSApplication.shared
let delegate = StageApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
