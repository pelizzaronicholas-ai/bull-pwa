import Foundation
import SwiftUI
import WatchConnectivity
import CoreMotion
import CoreLocation

// Stato mostrato sul Watch. Tutti i campi sono opzionali: nessun dato inventato, senza sorgente si mostra "—" / "n.d."
struct WState: Codable {
    var timerSecs: Int? = nil
    var timerRunning: Bool? = nil
    var distM: Int? = nil
    var distUnit: String? = nil        // "m" | "yd"
    var elev: Double? = nil            // nell'unità angolare scelta nel Setup
    var drift: Double? = nil           // positivo = destra
    var angUnit: String? = nil         // "MIL" | "MOA"
    var windSpeed: Double? = nil
    var windUnit: String? = nil        // "m/s" | "mph"
    var stageLabel: String? = nil      // es. "STAGE 2"
    var live: Bool? = nil
    var cantDeg: Double? = nil         // solo se il Watch e' montato sul fucile o c'e' il Visore
    var stab: Double? = nil
    var shots: [Double]? = nil         // tempi colpo (s)
    var best: Double? = nil
    // 7 pagine (mockup approvato 01/01/2027): tutto già calcolato dall'iPhone
    var card: [WRow]? = nil            // range card personalizzata
    var stg: WStg? = nil               // stage corrente (finestra di 4 bersagli)
    var wnd: WWind? = nil              // vento
    var nav: [WNav]? = nil             // punti mappa più vicini (max 2)
    var sq: [WMate]? = nil             // membri squadra
    var sh: Bool? = nil                // condivisione posizione attiva
}
struct WRow: Codable { var d: Int; var e: Double?; var w: Double?; var cur: Bool? }
struct WTgt: Codable { var id: String; var d: Int; var s: Int; var cur: Bool? }
struct WStg: Codable { var name: String?; var i: Int; var n: Int; var par: Int?; var si: Int?; var sn: Int?; var tgts: [WTgt] }
struct WWind: Codable { var spd: Double?; var from: Int?; var corr: Double? }
struct WNav: Codable { var l: String; var d: Int; var b: Int }
struct WMate: Codable { var n: String; var d: Int?; var b: Int? }

final class WatchModel: NSObject, ObservableObject, WCSessionDelegate, CLLocationManagerDelegate {
    @Published var state = WState()
    @Published var reachable = false
    @Published var localCant: Double? = nil      // cant misurato dal Watch (provvisorio: asse di gravita', da tarare)
    @Published var heading: Double? = nil        // gradi da nord (bussola del Watch), per la pagina MAPPA
    private let motion = CMMotionManager()
    private let loc = CLLocationManager()
    private var distWork: DispatchWorkItem?
    private var lastCantSent = Date.distantPast

    // cant mostrato: quello misurato dal Watch, altrimenti quello inviato dall'iPhone (Visore)
    var cant: Double? { localCant ?? state.cantDeg }

    override init() {
        super.init()
        startMotion()
        loc.delegate = self
        loc.requestWhenInUseAuthorization()
        if CLLocationManager.headingAvailable() { loc.startUpdatingHeading() }
        if WCSession.isSupported() {
            let s = WCSession.default
            s.delegate = self
            s.activate()
        }
    }

    private func startMotion() {
        guard motion.isDeviceMotionAvailable else { return }
        motion.deviceMotionUpdateInterval = 0.2
        motion.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
            guard let self = self, let g = m?.gravity else { return }
            let deg = (atan2(g.x, -g.z) * 180 / Double.pi * 10).rounded() / 10
            self.localCant = deg
            let now = Date()
            if now.timeIntervalSince(self.lastCantSent) >= 0.25,
               WCSession.default.activationState == .activated, WCSession.default.isReachable {
                self.lastCantSent = now
                WCSession.default.sendMessage(["cant": deg], replyHandler: nil, errorHandler: nil)
            }
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        let h = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
        DispatchQueue.main.async { self.heading = h }
    }

    // Imposta la distanza sull'iPhone (un solo invio dopo 0,3 s senza ulteriori cambi)
    func setDist(_ m: Int) {
        distWork?.cancel()
        let w = DispatchWorkItem { [weak self] in self?.send("dist:\(m)") }
        distWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3, execute: w)
    }

    // Comandi verso l'iPhone
    func send(_ cmd: String) {
        guard WCSession.default.activationState == .activated, WCSession.default.isReachable else { return }
        WCSession.default.sendMessage(["cmd": cmd], replyHandler: nil, errorHandler: nil)
    }

    private func apply(_ dict: [String: Any]) {
        guard let json = dict["state"] as? String, let data = json.data(using: .utf8),
              let st = try? JSONDecoder().decode(WState.self, from: data) else { return }
        DispatchQueue.main.async { self.state = st }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
        apply(session.receivedApplicationContext)
    }
    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }
    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) { apply(applicationContext) }
    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) { apply(message) }
}

func fmt(_ v: Double?, _ d: Int = 1) -> String {
    guard let v = v else { return "—" }
    return String(format: "%.\(d)f", v).replacingOccurrences(of: ".", with: ",")
}
func mmss(_ s: Int?) -> String {
    guard let s = s else { return "—:—" }
    return String(format: "%02d:%02d", max(0, s) / 60, max(0, s) % 60)
}

// Direzione cardinale in italiano (O = ovest)
func cardinal(_ deg: Int) -> String {
    let n = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"]
    return n[Int(((Double(deg).truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360) + 22.5) / 45) % 8]
}
