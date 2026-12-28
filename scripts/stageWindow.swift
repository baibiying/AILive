import Cocoa
import WebKit

final class StageApp: NSObject, NSApplicationDelegate {
  var window: NSWindow?
  var web: WKWebView?
  var keepAlive: Timer?
  var activity: NSObjectProtocol?

  func applicationDidFinishLaunching(_ notification: Notification) {
    activity = ProcessInfo.processInfo.beginActivity(
      options: [.userInitiated, .idleSystemSleepDisabled, .latencyCritical],
      reason: "Keep the cat stage playing during live capture"
    )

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
    window.level = .normal
    window.collectionBehavior = [.canJoinAllSpaces]
    window.isReleasedWhenClosed = true

    let config = WKWebViewConfiguration()
    config.mediaTypesRequiringUserActionForPlayback = []
    config.websiteDataStore = .nonPersistent()
    let web = WKWebView(frame: NSRect(origin: .zero, size: rect.size), configuration: config)
    web.autoresizingMask = [.width, .height]
    window.contentView = web
    if let url = URL(string: "http://127.0.0.1:5173/?stage=1&clean=1&r=\(Int(Date().timeIntervalSince1970))") {
      web.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData))
    }

    keepAlive = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { [weak web] _ in
      web?.callAsyncJavaScript(
        """
        const videos = [...document.querySelectorAll('.stage-video')];
        const active = videos.find((video) => video.dataset.active === '1');
        if (!active || active.readyState < 2) return 'wait';
        if (!active.paused && !active.ended) return 'playing';
        try {
          await active.play();
          return 'resumed';
        } catch (error) {
          return 'blocked';
        }
        """,
        arguments: [:],
        in: nil,
        in: .page
      ) { _ in }
    }

    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    self.window = window
    self.web = web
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
