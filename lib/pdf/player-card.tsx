import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";

const s = StyleSheet.create({
  page: { padding: 50, fontFamily: "Helvetica", color: "#0b1220" },
  border: { borderWidth: 4, borderColor: "#0f766e", padding: 40, height: "100%", alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 16, color: "#0f766e", marginBottom: 8 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 24, textAlign: "center" },
  name: { fontSize: 32, fontWeight: "bold", color: "#0f766e", marginVertical: 16 },
  body: { fontSize: 13, color: "#334155", textAlign: "center", marginBottom: 8 },
  award: { fontSize: 20, fontWeight: "bold", marginTop: 8 },
  footer: { fontSize: 10, color: "#64748b", marginTop: 40 },
});

export type CardData = { academyName: string; playerName: string; registrationNo: string; awardTitle?: string; period?: string };

function Cert({ d }: { d: CardData }) {
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.border}>
          <Text style={s.brand}>{d.academyName}</Text>
          <Text style={s.title}>Certificate of {d.awardTitle ? "Achievement" : "Membership"}</Text>
          <Text style={s.body}>This certifies that</Text>
          <Text style={s.name}>{d.playerName}</Text>
          <Text style={s.body}>Registration No: {d.registrationNo}</Text>
          {d.awardTitle ? (
            <>
              <Text style={s.body}>has been awarded</Text>
              <Text style={s.award}>🏆 {d.awardTitle}</Text>
              {d.period && <Text style={s.body}>for {d.period}</Text>}
            </>
          ) : (
            <Text style={s.body}>is a registered member of our cricket academy.</Text>
          )}
          <Text style={s.footer}>Issued by {d.academyName}</Text>
        </View>
      </Page>
    </Document>
  );
}

export function renderPlayerCard(d: CardData): Promise<Buffer> {
  return renderToBuffer(<Cert d={d} />);
}
