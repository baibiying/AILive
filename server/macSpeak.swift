import AVFoundation
import Foundation

let args = CommandLine.arguments
guard args.count >= 4 else {
  fputs("usage: macSpeak <text> <voiceId> <out.wav>\n", stderr)
  exit(1)
}

let text = args[1]
let voiceId = args[2]
let outPath = args[3]

func identifier(for voiceId: String) -> String {
  switch voiceId {
  case "voice-warm-b":
    return "com.apple.voice.compact.zh-CN.Tingting"
  case "voice-soft-c":
    return "com.apple.voice.compact.zh-TW.Meijia"
  default:
    return "com.apple.ttsbundle.siri_yushu_zh-CN_compact"
  }
}

func resolveVoice(_ voiceId: String) -> AVSpeechSynthesisVoice? {
  if let exact = AVSpeechSynthesisVoice(identifier: identifier(for: voiceId)) {
    return exact
  }
  if let yushu = AVSpeechSynthesisVoice(identifier: "com.apple.ttsbundle.siri_yushu_zh-CN_compact") {
    return yushu
  }
  return AVSpeechSynthesisVoice(language: "zh-CN")
}

guard let voice = resolveVoice(voiceId) else {
  fputs("no zh voice\n", stderr)
  exit(2)
}

final class Writer {
  let synth = AVSpeechSynthesizer()
  var file: AVAudioFile?
  var frames: AVAudioFramePosition = 0
  var failed = false
}

let writer = Writer()
let utter = AVSpeechUtterance(string: text)
utter.voice = voice
utter.rate = 0.47
utter.pitchMultiplier = 1.03
utter.volume = 1.0

writer.synth.write(utter) { buffer in
  guard let pcm = buffer as? AVAudioPCMBuffer else { return }
  if pcm.frameLength == 0 {
    CFRunLoopStop(CFRunLoopGetMain())
    return
  }
  do {
    if writer.file == nil {
      let settings: [String: Any] = [
        AVFormatIDKey: Int(kAudioFormatLinearPCM),
        AVSampleRateKey: pcm.format.sampleRate,
        AVNumberOfChannelsKey: Int(pcm.format.channelCount),
        AVLinearPCMBitDepthKey: 16,
        AVLinearPCMIsFloatKey: false,
        AVLinearPCMIsBigEndianKey: false,
        AVLinearPCMIsNonInterleaved: false,
      ]
      writer.file = try AVAudioFile(
        forWriting: URL(fileURLWithPath: outPath),
        settings: settings
      )
    }
    try writer.file?.write(from: pcm)
    writer.frames += AVAudioFramePosition(pcm.frameLength)
  } catch {
    writer.failed = true
    fputs("write error \(error)\n", stderr)
    CFRunLoopStop(CFRunLoopGetMain())
  }
}

DispatchQueue.main.asyncAfter(deadline: .now() + 16) {
  if writer.frames == 0 {
    fputs("timeout\n", stderr)
    writer.failed = true
    CFRunLoopStop(CFRunLoopGetMain())
  }
}

CFRunLoopRun()
writer.file = nil
if writer.failed || writer.frames == 0 {
  exit(4)
}
