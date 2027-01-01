import SwiftUI

// Palette Watch (tavola campioni approvata): nero-verde + lime, bianco crema
enum VT {
    static let bg0 = Color(red: 0.008, green: 0.039, blue: 0.020)
    static let bg1 = Color(red: 0.031, green: 0.063, blue: 0.043)
    static let card = Color(red: 0.047, green: 0.082, blue: 0.063)
    static let lime = Color(red: 0.804, green: 0.886, blue: 0.263)
    static let limeDark = Color(red: 0.522, green: 0.678, blue: 0.208)
    static let cream = Color(red: 0.918, green: 0.918, blue: 0.824)
    static let white = Color(red: 0.965, green: 0.957, blue: 0.914)
    static let label = Color(red: 0.561, green: 0.627, blue: 0.561)
    static let grey = Color(red: 0.420, green: 0.459, blue: 0.420)
    static let border = Color(red: 0.114, green: 0.173, blue: 0.125)
    static let cyan = Color(red: 0.498, green: 0.847, blue: 0.910)
    static let gold = Color(red: 0.914, green: 0.749, blue: 0.337)
}

struct VCard: ViewModifier {
    var hot: Bool = false
    func body(content: Content) -> some View {
        content
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(LinearGradient(colors: [Color(red: 0.07, green: 0.12, blue: 0.08), VT.bg0], startPoint: .topLeading, endPoint: .bottomTrailing))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(hot ? VT.lime.opacity(0.75) : VT.border, lineWidth: hot ? 1.5 : 1)
            )
            .shadow(color: hot ? VT.lime.opacity(0.25) : Color.black.opacity(0.4), radius: hot ? 6 : 3, x: 0, y: 2)
    }
}

extension View {
    func vCard(hot: Bool = false) -> some View { modifier(VCard(hot: hot)) }
}

// Anello perimetrale: lime = sorgente cant valida (Watch montato sul fucile), grigio = n.d.
struct PerimeterRing: View {
    var valid: Bool
    var body: some View {
        RoundedRectangle(cornerRadius: 52, style: .continuous)
            .strokeBorder(valid ? VT.lime : VT.grey.opacity(0.7), lineWidth: valid ? 2.5 : 1.5)
            .shadow(color: valid ? VT.lime.opacity(0.7) : Color.clear, radius: 5)
            .ignoresSafeArea()
            .allowsHitTesting(false)
    }
}

struct VLogo: View {
    var body: some View {
        HStack(spacing: 4) {
            Path { p in
                p.move(to: CGPoint(x: 0, y: 0)); p.addLine(to: CGPoint(x: 7, y: 0)); p.addLine(to: CGPoint(x: 11, y: 10))
                p.addLine(to: CGPoint(x: 15, y: 0)); p.addLine(to: CGPoint(x: 22, y: 0)); p.addLine(to: CGPoint(x: 11, y: 19)); p.closeSubpath()
            }
            .fill(VT.lime)
            .frame(width: 22, height: 19)
            Text("B.U.L.L.").font(.system(size: 13, weight: .medium)).tracking(2).foregroundColor(VT.white)
        }
    }
}
