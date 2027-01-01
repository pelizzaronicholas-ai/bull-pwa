import SwiftUI

struct RootView: View {
    @EnvironmentObject var model: WatchModel
    @State private var page = 0

    var body: some View {
        ZStack {
            LinearGradient(colors: [VT.bg1, VT.bg0], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            // filigrana toro: 10% su tutte le pagine, 5% sulla MAPPA (come sull'iPhone)
            Image("Toro").renderingMode(.template).resizable().scaledToFit()
                .foregroundColor(VT.lime).opacity(page == 4 ? 0.05 : 0.10).padding(24).allowsHitTesting(false)
            // 7 pagine (mockup approvato): HOME, RANGE CARD, STAGE, VENTO, MAPPA, SQUADRA, RADAR
            TabView(selection: $page) {
                HomePage().tag(0)
                RangePage().tag(1)
                StagePage().tag(2)
                VentoPage().tag(3)
                MappaPage().tag(4)
                SquadraPage().tag(5)
                RadarPage().tag(6)
            }
            .tabViewStyle(.page)
            PageRing(hot: page == 0)
        }
    }
}

// Anello perimetrale: lime pieno su HOME, attenuato sulle altre pagine
struct PageRing: View {
    var hot: Bool
    var body: some View {
        RoundedRectangle(cornerRadius: 52, style: .continuous)
            .strokeBorder(VT.lime.opacity(hot ? 1 : 0.25), lineWidth: hot ? 2.5 : 1.5)
            .ignoresSafeArea().allowsHitTesting(false)
    }
}

struct PageTitle: View {
    var text: String
    var body: some View {
        Text(text).font(.system(size: 10, weight: .medium)).tracking(2).foregroundColor(VT.label)
    }
}

struct Small: View {
    var text: String
    var color: Color = VT.label
    var body: some View { Text(text).font(.system(size: 9, weight: .medium)).tracking(1).foregroundColor(color) }
}

// Riga a tre colonne usata da RANGE CARD, STAGE e SQUADRA
struct TriRow: View {
    var a: String; var b: String; var c: String
    var hot: Bool = false
    var dim: Bool = false
    var cColor: Color = VT.cyan
    var body: some View {
        HStack {
            Text(a).foregroundColor(hot ? VT.lime : VT.grey).frame(width: 40, alignment: .leading)
            Spacer()
            Text(b).foregroundColor(VT.white)
            Spacer()
            Text(c).foregroundColor(cColor).frame(minWidth: 34, alignment: .trailing)
        }
        .font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.6)
        .padding(.horizontal, 10).padding(.vertical, 5)
        .vCard(hot: hot)
        .opacity(dim ? 0.55 : 1)
    }
}

// 1 — HOME: timer, alzo, vento, distanza (Crown ±5 m), bersaglio, colpi
struct HomePage: View {
    @EnvironmentObject var model: WatchModel
    @State private var crown: Double = 150
    var body: some View {
        let s = model.state
        let cur = s.stg?.tgts.first(where: { $0.cur == true })
        VStack(spacing: 2) {
            PageTitle(text: "HOME")
            Text(mmss(s.timerSecs)).font(.system(size: 42, weight: .heavy)).foregroundColor(VT.lime)
                .minimumScaleFactor(0.6).lineLimit(1)
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 0) {
                    Small(text: "ALZO \((s.elev ?? 0) >= 0 ? "SU" : "GIU") · \(s.angUnit ?? "MIL")")
                    Text(fmt(s.elev.map { abs($0) }, 2)).font(.system(size: 30, weight: .heavy)).foregroundColor(VT.white)
                        .minimumScaleFactor(0.6).lineLimit(1)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 0) {
                    Small(text: "VENTO \((s.drift ?? 0) >= 0 ? "DX" : "SX")")
                    Text(fmt(s.drift.map { abs($0) }, 2)).font(.system(size: 22, weight: .heavy)).foregroundColor(VT.cyan)
                }
            }
            Rectangle().fill(VT.border).frame(height: 1)
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 0) {
                    Small(text: "DISTANZA")
                    HStack(alignment: .firstTextBaseline, spacing: 2) {
                        Text(s.distM.map { String($0) } ?? "—").font(.system(size: 26, weight: .heavy)).foregroundColor(VT.white)
                        Text(s.distUnit ?? "m").font(.system(size: 12, weight: .bold)).foregroundColor(VT.label)
                    }
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 0) {
                    Small(text: "BERS.")
                    Text(cur?.id ?? "—").font(.system(size: 26, weight: .heavy)).foregroundColor(VT.lime)
                }
            }
            Small(text: "COLPI \(cur.map { String($0.s) } ?? "—")")
        }
        .padding(.horizontal, 18).padding(.top, 4)
        .focusable()
        .digitalCrownRotation($crown, from: 10, through: 2000, by: 5, sensitivity: .medium, isContinuous: false, isHapticFeedbackEnabled: true)
        .onChange(of: crown) { v in model.setDist(Int(v)) }
        .onAppear { if let d = s.distM { crown = Double(d) } }
    }
}

// 2 — RANGE CARD: le 5 distanze personalizzate, tocco = imposta distanza
struct RangePage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        VStack(spacing: 3) {
            PageTitle(text: "RANGE CARD")
            HStack {
                Small(text: "DIST").frame(width: 40, alignment: .leading)
                Spacer(); Small(text: "ALZO"); Spacer()
                Small(text: "VENTO").frame(minWidth: 34, alignment: .trailing)
            }.padding(.horizontal, 10)
            if let rows = model.state.card, !rows.isEmpty {
                ForEach(0..<rows.count, id: \.self) { i in
                    let r = rows[i]
                    Button { model.setDist(r.d) } label: {
                        TriRow(a: String(r.d), b: fmt(r.e, 2), c: fmt(r.w, 2), hot: r.cur == true)
                    }.buttonStyle(.plain)
                }
            } else {
                Spacer(); Text("In attesa dall'iPhone").font(.system(size: 12)).foregroundColor(VT.label); Spacer()
            }
            Small(text: "MODIFICA SU iPHONE")
        }
        .padding(.horizontal, 14).padding(.top, 4)
    }
}

// 3 — STAGE: finestra di 4 bersagli attorno a quello attivo, tocco = avvia / bersaglio successivo
struct StagePage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let g = model.state.stg
        VStack(spacing: 4) {
            PageTitle(text: g.map { "STAGE \($0.si ?? 1)/\($0.sn ?? 1)" } ?? "STAGE")
            if let g = g {
                Text("\((g.name ?? "GARA").uppercased())\(g.par.map { " · \($0) s" } ?? "")")
                    .font(.system(size: 20, weight: .heavy)).foregroundColor(VT.lime).lineLimit(1).minimumScaleFactor(0.5)
                ForEach(0..<g.tgts.count, id: \.self) { i in
                    let t = g.tgts[i]
                    TriRow(a: t.id, b: "\(t.d) m", c: String(t.s), hot: t.cur == true, dim: t.cur != true && i == g.tgts.count - 1, cColor: VT.label)
                }
                Small(text: "\(g.n) BERSAGLI · TAP = \(model.state.timerRunning == true ? "PROSSIMO" : "AVVIA")")
            } else {
                Spacer(); Text("Nessuno stage attivo").font(.system(size: 12)).foregroundColor(VT.label); Spacer()
            }
        }
        .padding(.horizontal, 14).padding(.top, 4)
        .contentShape(Rectangle())
        .onTapGesture { model.send(model.state.timerRunning == true ? "nextTarget" : "timer") }
    }
}

// 4 — VENTO: freccia sul quadrante (verso cui spinge), m/s, provenienza come ora del quadrante, correzione
struct VentoPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let w = model.state.wnd
        let from = Double(w?.from ?? 0)
        VStack(spacing: 2) {
            PageTitle(text: "VENTO")
            ZStack {
                Circle().stroke(VT.border, lineWidth: 2).frame(width: 104, height: 104)
                Rectangle().fill(VT.white).frame(width: 2, height: 8).offset(y: -56)
                Image(systemName: "arrow.up").font(.system(size: 54, weight: .bold)).foregroundColor(VT.cyan)
                    .rotationEffect(.degrees(from + 180))        // il vento da "from" spinge verso from+180
                    .opacity(w?.from == nil ? 0.2 : 1)
            }
            HStack(alignment: .firstTextBaseline, spacing: 2) {
                Text(fmt(w?.spd, 1)).font(.system(size: 32, weight: .heavy)).foregroundColor(VT.cyan)
                Text(model.state.windUnit ?? "m/s").font(.system(size: 12, weight: .bold)).foregroundColor(VT.label)
            }
            Small(text: "DA \(clock(w?.from)) · CORR. \((w?.corr ?? 0) >= 0 ? "DX" : "SX") \(fmt(w?.corr.map { abs($0) }, 2))")
        }
        .padding(.top, 4)
    }
    private func clock(_ deg: Int?) -> String {
        guard let d = deg else { return "—" }
        let h = (((d % 360) + 360) % 360 + 15) / 30 % 12
        return "H\(h == 0 ? 12 : h)"
    }
}

// 5 — MAPPA: bussola che ruota col Watch + punto (WP/T) più vicino
struct MappaPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let hd = model.heading ?? 0
        let nav = model.state.nav ?? []
        VStack(spacing: 3) {
            PageTitle(text: "MAPPA")
            ZStack {
                Circle().stroke(VT.border, lineWidth: 2).frame(width: 112, height: 112)
                ForEach(Array(["N", "E", "S", "O"].enumerated()), id: \.offset) { i, l in
                    Text(l).font(.system(size: i == 0 ? 13 : 10, weight: i == 0 ? .bold : .medium))
                        .foregroundColor(i == 0 ? VT.white : VT.label)
                        .offset(y: -44).rotationEffect(.degrees(Double(i) * 90 - hd))
                }
                Rectangle().fill(VT.lime).frame(width: 3, height: 8).offset(y: -58)   // avanti = dove punta il Watch
                Circle().fill(VT.cyan).frame(width: 8, height: 8)
                ForEach(0..<nav.count, id: \.self) { i in
                    let p = nav[i]
                    let r: CGFloat = i == 0 ? 30 : 42
                    Circle().fill(i == 0 ? VT.lime : VT.white).frame(width: 8, height: 8)
                        .offset(y: -r).rotationEffect(.degrees(Double(p.b) - hd))
                }
            }
            if let a = nav.first {
                HStack(spacing: 4) {
                    Text(a.l).foregroundColor(VT.lime)
                    Text("\(a.d) m").foregroundColor(VT.white)
                    Text(cardinal(a.b)).foregroundColor(VT.label).font(.system(size: 12, weight: .bold))
                }.font(.system(size: 20, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.6)
                if nav.count > 1 { Small(text: "\(nav[1].l) · \(nav[1].d) m \(cardinal(nav[1].b))") }
            } else {
                Small(text: "NESSUN PUNTO · IMPOSTALI SU iPHONE")
            }
        }
        .padding(.top, 4)
    }
}

// 6 — SQUADRA: elenco membri con distanza e direzione (sola lettura)
struct SquadraPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        VStack(spacing: 4) {
            PageTitle(text: "SQUADRA")
            if let m = model.state.sq, !m.isEmpty {
                ForEach(0..<min(m.count, 4), id: \.self) { i in
                    let x = m[i]
                    HStack {
                        Text(x.n.uppercased()).foregroundColor(x.d == nil ? VT.grey : VT.white)
                        Spacer()
                        Text(x.d.map { d in "\(d) m\(x.b.map { " " + cardinal($0) } ?? "")" } ?? "fuori")
                            .foregroundColor(x.d == nil ? VT.grey : VT.lime)
                    }
                    .font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.6)
                    .padding(.horizontal, 10).padding(.vertical, 5).vCard()
                    .opacity(x.d == nil ? 0.55 : 1)
                }
            } else {
                Spacer(); Text("Nessun membro").font(.system(size: 12)).foregroundColor(VT.label); Spacer()
            }
            HStack(spacing: 3) {
                Small(text: "CONDIVIDI POSIZIONE ·")
                Small(text: model.state.sh == true ? "ON" : "OFF", color: model.state.sh == true ? VT.lime : VT.grey)
            }
            Small(text: "\(model.state.sq?.count ?? 0) MEMBRI")
        }
        .padding(.horizontal, 14).padding(.top, 4)
    }
}

// 7 — RADAR: posizioni di tutti, tu al centro, nord in alto. Anelli a 100 e 200 m; oltre 200 m il punto resta sul bordo
struct RadarPage: View {
    @EnvironmentObject var model: WatchModel
    var body: some View {
        let sq = model.state.sq ?? []
        GeometryReader { geo in
            let R = min(geo.size.width, geo.size.height) * 0.36
            ZStack {
                Circle().stroke(VT.border, lineWidth: 2).frame(width: R * 2, height: R * 2)
                Circle().stroke(VT.border.opacity(0.7), lineWidth: 1.5).frame(width: R, height: R)
                Text("N").font(.system(size: 12, weight: .bold)).foregroundColor(VT.white).offset(y: -R - 9)
                Text("100").font(.system(size: 8)).foregroundColor(VT.grey).offset(x: -R / 2 - 10, y: 0)
                Text("200").font(.system(size: 8)).foregroundColor(VT.grey).offset(x: -R - 10, y: 0)
                Image(systemName: "location.north.fill").font(.system(size: 14)).foregroundColor(VT.cyan)
                ForEach(0..<sq.count, id: \.self) { i in
                    let m = sq[i]
                    if let d = m.d, let b = m.b {
                        let rr = min(Double(d) / 200.0, 1.0) * Double(R)
                        let x = CGFloat(rr * sin(Double(b) * Double.pi / 180))
                        let y = CGFloat(-rr * cos(Double(b) * Double.pi / 180))
                        VStack(spacing: 0) {
                            Circle().fill(VT.lime).frame(width: 9, height: 9)
                            Text(m.n.uppercased()).font(.system(size: 9, weight: .bold)).foregroundColor(VT.white)
                            Text("\(d) m \(cardinal(b))").font(.system(size: 8)).foregroundColor(VT.lime)
                        }.offset(x: x, y: y + 8)
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height - 10, alignment: .center)
            .position(x: geo.size.width / 2, y: geo.size.height / 2)
        }
        .overlay(alignment: .top) { PageTitle(text: "SQUADRA · RADAR").padding(.top, 4) }
        .overlay(alignment: .bottom) {
            VStack(spacing: 0) {
                let fuori = sq.filter { $0.d == nil }.map { $0.n.uppercased() }
                if !fuori.isEmpty { Small(text: "FUORI: " + fuori.joined(separator: ", "), color: VT.grey) }
                Small(text: "TU AL CENTRO · NORD IN ALTO")
            }.padding(.bottom, 8)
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
