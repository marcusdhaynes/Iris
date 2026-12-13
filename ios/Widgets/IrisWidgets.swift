import WidgetKit
import SwiftUI

struct IrisAction: Identifiable {
 let id: String
 let name: String
 let symbol: String
 var url: URL { URL(string: "com.somniel.iris://quick/" + id)! }
 static let all = [
 IrisAction(id: "call", name: "Voice Call", symbol: "phone.fill"),
 IrisAction(id: "video", name: "Video Call", symbol: "video.fill"),
 IrisAction(id: "message", name: "New Message", symbol: "bubble.left.fill"),
 IrisAction(id: "photo", name: "Quick Picture", symbol: "camera.fill"),
 IrisAction(id: "clip", name: "Quick Video", symbol: "record.circle"),
 IrisAction(id: "voice", name: "Voice Message", symbol: "mic.fill"),
 IrisAction(id: "chats", name: "Chats", symbol: "bubble.left.and.bubble.right.fill"),
 IrisAction(id: "missed", name: "Missed Calls", symbol: "phone.arrow.down.left"),
 IrisAction(id: "settings", name: "Settings", symbol: "gearshape.fill")
 ]
}
struct IrisEntry: TimelineEntry { let date: Date }
struct IrisProvider: TimelineProvider {
 func placeholder(in context: Context) -> IrisEntry { IrisEntry(date: .now) }
 func getSnapshot(in context: Context, completion: @escaping (IrisEntry) -> Void) { completion(IrisEntry(date: .now)) }
 func getTimeline(in context: Context, completion: @escaping (Timeline<IrisEntry>) -> Void) { completion(Timeline(entries: [IrisEntry(date: .now)], policy: .never)) }
}
struct IrisSpeedStrip: View {
 let action: IrisAction
 var body: some View {
  HStack(spacing: 5) {
   Text("Speed Dial").font(.caption2).foregroundStyle(.secondary)
   ForEach(1...3,id: \.self) { slot in
    Link(destination: URL(string:"com.somniel.iris://quick/" + (["call","video","message","photo","clip","voice","chats"].contains(action.id) ? action.id : "call") + "-slot" + String(slot))!) {
     Text("0"+String(slot)).font(.caption.weight(.semibold)).frame(maxWidth:.infinity,minHeight:30).background(.white.opacity(0.10),in:RoundedRectangle(cornerRadius:8)).foregroundStyle(.white)
    }.accessibilityLabel("Speed Dial 0"+String(slot))
   }
  }
 }
}
struct IrisActionTile: View {
 let action: IrisAction
 var body: some View {
  VStack(spacing: 6) {
   Image(systemName: action.symbol).font(.system(size: 24, weight: .medium)).foregroundStyle(Color(red: 0.78, green: 0.64, blue: 0.99))
   Text(action.name).font(.caption2.weight(.semibold)).multilineTextAlignment(.center).foregroundStyle(.white)
  }.frame(maxWidth: .infinity, maxHeight: .infinity).padding(4)
    .background(.white.opacity(0.07), in: RoundedRectangle(cornerRadius: 12))
 }
}
protocol IrisActionKey { static var index: Int { get } }
enum CallKey: IrisActionKey { static let index = 0 }
enum VideoKey: IrisActionKey { static let index = 1 }
enum MessageKey: IrisActionKey { static let index = 2 }
enum PhotoKey: IrisActionKey { static let index = 3 }
enum ClipKey: IrisActionKey { static let index = 4 }
enum VoiceKey: IrisActionKey { static let index = 5 }
enum ChatsKey: IrisActionKey { static let index = 6 }
enum MissedKey: IrisActionKey { static let index = 7 }
enum SettingsKey: IrisActionKey { static let index = 8 }
struct IrisSingleWidget<Key: IrisActionKey>: Widget {
 var action: IrisAction { IrisAction.all[Key.index] }
 var body: some WidgetConfiguration {
  StaticConfiguration(kind: "iris." + action.id, provider: IrisProvider()) { _ in
   VStack(spacing:6) {
    Link(destination:action.url) { IrisActionTile(action:action) }
    IrisSpeedStrip(action:action)
   }.containerBackground(for: .widget) { LinearGradient(colors: [Color(red: 0.25, green: 0.17, blue: 0.39), Color(red: 0.10, green: 0.09, blue: 0.15)], startPoint: .topLeading, endPoint: .bottomTrailing) }
  }.configurationDisplayName(action.name).description("Open this Iris action from your Home Screen.").supportedFamilies([.systemMedium])
 }
}
protocol IrisPanelKey { static var capture: Bool { get } }
enum QuickPanelKey: IrisPanelKey { static let capture = false }
enum CapturePanelKey: IrisPanelKey { static let capture = true }
struct IrisPanelWidget<Key: IrisPanelKey>: Widget {
 var capture: Bool { Key.capture }
 var body: some WidgetConfiguration {
  StaticConfiguration(kind: capture ? "iris.capture" : "iris.panel", provider: IrisProvider()) { _ in
   let actions = capture ? Array(IrisAction.all[3...5]) + [IrisAction.all[2]] : Array(IrisAction.all.prefix(8))
   VStack(alignment: .leading, spacing: 5) {
    Text(capture ? "Iris Capture" : "Iris Quick Actions").font(.caption.weight(.semibold)).foregroundStyle(.white)
    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 5), count: 4), spacing: 5) {
     ForEach(actions) { action in Link(destination: action.url) { IrisActionTile(action: action) } }
    }
    IrisSpeedStrip(action:IrisAction.all[0])
   }.containerBackground(for: .widget) { LinearGradient(colors: [Color(red: 0.25, green: 0.17, blue: 0.39), Color(red: 0.10, green: 0.09, blue: 0.15)], startPoint: .topLeading, endPoint: .bottomTrailing) }
  }.configurationDisplayName(capture ? "Iris Capture" : "Iris Quick Actions").description("Quick communication and media actions.").supportedFamilies([.systemLarge])
 }
}
@main struct IrisWidgetBundle: WidgetBundle {
 var body: some Widget {
 IrisSingleWidget<CallKey>()
 IrisSingleWidget<VideoKey>()
 IrisSingleWidget<MessageKey>()
 IrisSingleWidget<PhotoKey>()
 IrisSingleWidget<ClipKey>()
 IrisSingleWidget<VoiceKey>()
 IrisSingleWidget<ChatsKey>()
 IrisSingleWidget<MissedKey>()
 IrisSingleWidget<SettingsKey>()
 IrisPanelBundle().body
 }
}
struct IrisPanelBundle: WidgetBundle {
 var body: some Widget {
  IrisPanelWidget<QuickPanelKey>()
  IrisPanelWidget<CapturePanelKey>()
 }
}
