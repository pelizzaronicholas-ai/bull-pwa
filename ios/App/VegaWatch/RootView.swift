import SwiftUI

struct RootView: View {
    @EnvironmentObject var model: WatchModel
    @State private var page = 0

    var body: some View {
        let cantValid = model.cant != nil
        ZStack {
            LinearGradient(colors: [VT.bg1, VT.bg0], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            TabView(selection: $page) {
                DisplayPage().tag(0)
                CantPage().tag(1)
                ShotsPage().tag(2)
                ControlsPage().tag(3)
            }
            .tabViewStyle(.verticalPage)
            PerimeterRing(valid: cantValid)
        }
    }
}

// Intestazione comune: logo + stato collegamento iPhone (nessuna ora/icona di sistema finta)
struct Header: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        HStack {
            VLogo()
            Spacer()
            HStack(spacing: 3) {
                Circle().fill(model.reachable ? VT.lime : VT.grey).frame(width: 6, height: 6)
                Text(model.reachable ? "iPhone" : "n.d.").font(.system(size: 10, weight: .medium)).foregroundColor(VT.label)
            }
        }
    }
}

struct Pill: View {
    var title: String
    var value: String
    var unit: String
    var arrow: String? = nil
    var hot: Bool = false
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(title).font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
            HStack(spacing: 2) {
                if let a = arrow { Image(systemName: a).font(.system(size: 12, weight: .bold)).foregroundColor(hot ? VT.lime : VT.white) }
                Text(value).font(.system(size: 22, weight: .heavy)).foregroundColor(hot ? VT.lime : VT.white).minimumScaleFactor(0.6).lineLimit(1)
            }
            Text(unit).font(.system(size: 9, weight: .bold)).foregroundColor(VT.limeDark)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 8).padding(.vertical, 6)
        .vCard(hot: hot)
    }
}

// 01 — Display
struct DisplayPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let s = model.state
        VStack(alignment: .leading, spacing: 5) {
            Header()
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 0) {
                    Label("TIMER", systemImage: "timer").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                    Text(mmss(s.timerSecs)).font(.system(size: 38, weight: .heavy)).foregroundColor(VT.cream).minimumScaleFactor(0.6).lineLimit(1)
                }
                Spacer()
                if s.timerRunning == true {
                    HStack(spacing: 3) { Circle().fill(VT.lime).frame(width: 6, height: 6); Text("ATTIVO").font(.system(size: 9, weight: .semibold)).foregroundColor(VT.limeDark) }
                }
            }
            Rectangle().fill(LinearGradient(colors: [VT.lime.opacity(0), VT.lime, VT.lime.opacity(0)], startPoint: .leading, endPoint: .trailing)).frame(height: 2)
            VStack(alignment: .leading, spacing: 0) {
                Text("DISTANZA").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                HStack(alignment: .firstTextBaseline, spacing: 2) {
                    Text(s.distM.map { String($0) } ?? "—").font(.system(size: 34, weight: .heavy)).foregroundColor(VT.white)
                    Text(s.distUnit ?? "m").font(.system(size: 15, weight: .bold)).foregroundColor(VT.lime)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 8).padding(.vertical, 3).vCard()
            HStack(spacing: 4) {
                Pill(title: "ALZO", value: fmt(s.elev, 2), unit: s.angUnit ?? "MIL", arrow: "arrow.up", hot: true)
                Pill(title: "DERIVA", value: fmt(s.drift.map { abs($0) }, 1), unit: s.angUnit ?? "MIL", arrow: (s.drift ?? 0) >= 0 ? "arrow.right" : "arrow.left")
                Pill(title: "VENTO", value: fmt(s.windSpeed, 1), unit: s.windUnit ?? "m/s")
            }
            HStack(spacing: 4) {
                if s.live == true { Circle().fill(VT.lime).frame(width: 5, height: 5); Text("LIVE").font(.system(size: 9, weight: .semibold)).foregroundColor(VT.label) }
                if let l = s.stageLabel { Text("• \(l)").font(.system(size: 9, weight: .semibold)).foregroundColor(VT.label) }
            }
        }
        .padding(.horizontal, 14).padding(.top, 2)
    }
}

// 02 — Bolla cant: indicatore ad arco, valido solo con Watch sul fucile o Visore
struct CantPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let s = model.state
        let valid = model.cant != nil
        let deg = max(-15, min(15, model.cant ?? 0))
        VStack(spacing: 3) {
            Header()
            ZStack {
                Circle().trim(from: 0.12, to: 0.88).stroke(VT.border, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    .rotationEffect(.degrees(90)).frame(width: 128, height: 128)
                Circle().trim(from: 0.12, to: valid ? 0.88 : 0.12).stroke(
                    AngularGradient(colors: [VT.limeDark, VT.lime, VT.white], center: .center),
                    style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    .rotationEffect(.degrees(90)).frame(width: 128, height: 128)
                    .shadow(color: VT.lime.opacity(valid ? 0.6 : 0), radius: 6)
                Rectangle().fill(VT.border).frame(width: 90, height: 1)
                Rectangle().fill(VT.border).frame(width: 1, height: 90)
                Circle()
                    .fill(RadialGradient(colors: [VT.white, VT.grey.opacity(0.7)], center: .topLeading, startRadius: 1, endRadius: 24))
                    .frame(width: 30, height: 30)
                    .opacity(valid ? 1 : 0.35)
                    .offset(x: CGFloat(deg) * 3.2, y: -4)
            }
            .frame(height: 112)
            HStack(alignment: .firstTextBaseline) {
                Text("FUCILE · CANT").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                Spacer()
                Text(valid ? ((deg >= 0 ? "+" : "") + fmt(deg, 1) + "°") : "n.d.")
                    .font(.system(size: 26, weight: .heavy)).foregroundColor(valid ? VT.lime : VT.grey)
            }
            HStack(spacing: 4) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("STAB").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                    Text(s.stab == nil ? "n.d." : fmt(s.stab, 1) + " MIL").font(.system(size: 14, weight: .heavy)).foregroundColor(s.stab == nil ? VT.grey : VT.white)
                }.frame(maxWidth: .infinity, alignment: .leading).padding(6).vCard()
                VStack(alignment: .leading, spacing: 0) {
                    Text("TIMER").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                    Text(mmss(s.timerSecs)).font(.system(size: 14, weight: .heavy)).foregroundColor(VT.white)
                }.frame(maxWidth: .infinity, alignment: .leading).padding(6).vCard()
                VStack(alignment: .leading, spacing: 0) {
                    Text("DISTANZA").font(.system(size: 9, weight: .medium)).foregroundColor(VT.label)
                    Text(s.distM.map { "\($0) \(s.distUnit ?? "m")" } ?? "—").font(.system(size: 14, weight: .heavy)).foregroundColor(VT.white)
                }.frame(maxWidth: .infinity, alignment: .leading).padding(6).vCard()
            }
        }
        .padding(.horizontal, 14).padding(.top, 2)
    }
}

// 03 — Colpi
struct ShotsPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let s = model.state
        let shots = s.shots ?? []
        VStack(alignment: .leading, spacing: 4) {
            Header()
            Text("COLPI").font(.system(size: 20, weight: .heavy)).foregroundColor(VT.white)
            if let l = s.stageLabel {
                Text("● \(l)").font(.system(size: 10, weight: .semibold)).foregroundColor(VT.lime)
                    .padding(.horizontal, 8).padding(.vertical, 2).background(Capsule().fill(VT.lime.opacity(0.15)))
            }
            if shots.isEmpty {
                Text("Nessun colpo registrato").font(.system(size: 12)).foregroundColor(VT.label).padding(.top, 8)
                Spacer()
            } else {
                ForEach(Array(shots.prefix(3).enumerated()), id: \.offset) { i, t in
                    HStack {
                        ZStack { Circle().fill(i == 0 ? VT.lime : VT.card).frame(width: 22, height: 22)
                            Text("\(i + 1)").font(.system(size: 12, weight: .bold)).foregroundColor(i == 0 ? Color.black : VT.white) }
                        Text("colpo \(i + 1)").font(.system(size: 12)).foregroundColor(VT.white)
                        Spacer()
                        Text((i == 0 ? "" : "+") + fmt(t, 2)).font(.system(size: 20, weight: .heavy)).foregroundColor(VT.white)
                        Text("s").font(.system(size: 12, weight: .bold)).foregroundColor(VT.lime)
                    }
                    .padding(.horizontal, 6).padding(.vertical, 3).vCard(hot: i == 0)
                }
                if let b = s.best {
                    HStack {
                        Image(systemName: "trophy.fill").foregroundColor(VT.lime)
                        Text("BEST Δ").font(.system(size: 10, weight: .bold)).foregroundColor(VT.lime)
                        Spacer()
                        Text(fmt(b, 2)).font(.system(size: 28, weight: .heavy)).foregroundColor(VT.lime)
                        Text("s").font(.system(size: 14, weight: .bold)).foregroundColor(VT.lime)
                    }
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(LinearGradient(colors: [VT.lime.opacity(0.35), VT.limeDark.opacity(0.15)], startPoint: .top, endPoint: .bottom)))
                    .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(VT.lime.opacity(0.8), lineWidth: 1.2))
                }
            }
        }
        .padding(.horizontal, 14).padding(.top, 2)
    }
}

// 04 — Comandi (inviati all'iPhone)
struct CmdRow: View {
    var icon: String
    var title: String
    var hot: Bool = false
    var action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                Image(systemName: icon).font(.system(size: 18, weight: .semibold)).frame(width: 30, height: 30)
                    .foregroundColor(hot ? Color.black : VT.lime)
                Text(title).font(.system(size: 17, weight: .bold)).foregroundColor(hot ? Color.black : VT.white)
                Spacer()
                Image(systemName: "chevron.right").font(.system(size: 12, weight: .bold)).foregroundColor(hot ? Color.black : VT.white)
            }
            .padding(.horizontal, 8).padding(.vertical, 6)
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(hot ? AnyShapeStyle(LinearGradient(colors: [VT.lime, VT.limeDark], startPoint: .top, endPoint: .bottom)) : AnyShapeStyle(VT.card)))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(hot ? VT.lime : VT.border, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}

struct ControlsPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Header()
            Text("COMANDI").font(.system(size: 20, weight: .heavy)).foregroundColor(VT.white)
            CmdRow(icon: "scope", title: "Prossimo bersaglio", hot: true) { model.send("nextTarget") }
            CmdRow(icon: "timer", title: "Timer") { model.send("timer") }
            CmdRow(icon: "mic.fill", title: "Voce") { model.send("voice") }
            HStack(spacing: 3) {
                Circle().fill(model.reachable ? VT.lime : VT.grey).frame(width: 5, height: 5)
                Text(model.reachable ? "B.U.L.L. • CONTROL" : "iPhone non raggiungibile").font(.system(size: 9)).foregroundColor(VT.label)
            }
        }
        .padding(.horizontal, 14).padding(.top, 2)
    }
}
