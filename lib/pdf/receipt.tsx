import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { paiseToRupees } from "@/lib/utils";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 11, color: "#0b1220", fontFamily: "Helvetica" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, borderBottom: 2, borderColor: "#0f766e", paddingBottom: 12 },
  brand: { fontSize: 20, fontWeight: "bold", color: "#0f766e" },
  muted: { color: "#64748b" },
  badge: { backgroundColor: "#ecfdf5", color: "#047857", padding: 6, borderRadius: 4, fontSize: 12, fontWeight: "bold" },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  label: { color: "#64748b" },
  box: { marginTop: 16, border: 1, borderColor: "#e2e8f0", borderRadius: 6, padding: 14 },
  amount: { fontSize: 24, fontWeight: "bold", color: "#0f766e", marginTop: 6 },
});

export type ReceiptData = {
  academyName: string; academyContact?: string;
  receiptNo: string; date: string;
  playerName: string; registrationNo: string; category?: string | null; packageName?: string | null;
  payerName?: string | null; relationship?: string | null;
  amountMinor: number; method: string; gateway?: string | null; transactionId?: string | null;
};

const inr = (m: number) => `Rs. ${paiseToRupees(m).toLocaleString("en-IN")}`;

function ReceiptDoc({ d }: { d: ReceiptData }) {
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.brand}>{d.academyName}</Text>
            {d.academyContact && <Text style={s.muted}>{d.academyContact}</Text>}
            <Text style={s.muted}>Payment Receipt</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.badge}>PAID</Text>
            <Text style={{ marginTop: 6, fontWeight: "bold" }}>{d.receiptNo}</Text>
            <Text style={s.muted}>{d.date}</Text>
          </View>
        </View>

        <View style={s.box}>
          <Text style={{ fontWeight: "bold", marginBottom: 8 }}>Player Details</Text>
          <View style={s.row}><Text style={s.label}>Name</Text><Text>{d.playerName}</Text></View>
          <View style={s.row}><Text style={s.label}>Registration No</Text><Text>{d.registrationNo}</Text></View>
          {d.category && <View style={s.row}><Text style={s.label}>Category</Text><Text>{d.category}</Text></View>}
          {d.packageName && <View style={s.row}><Text style={s.label}>Package</Text><Text>{d.packageName}</Text></View>}
        </View>

        <View style={s.box}>
          <Text style={{ fontWeight: "bold", marginBottom: 8 }}>Payment Details</Text>
          {d.payerName && <View style={s.row}><Text style={s.label}>Paid By</Text><Text>{d.payerName}{d.relationship ? ` (${d.relationship})` : ""}</Text></View>}
          <View style={s.row}><Text style={s.label}>Method</Text><Text>{d.method}{d.gateway ? ` · ${d.gateway}` : ""}</Text></View>
          {d.transactionId && <View style={s.row}><Text style={s.label}>Transaction ID</Text><Text>{d.transactionId}</Text></View>}
          <View style={s.row}><Text style={s.label}>Date</Text><Text>{d.date}</Text></View>
          <Text style={s.label}>Amount Paid</Text>
          <Text style={s.amount}>{inr(d.amountMinor)}</Text>
        </View>

        <Text style={[s.muted, { marginTop: 40, textAlign: "center" }]}>This is a computer-generated receipt. Thank you for your payment.</Text>
      </Page>
    </Document>
  );
}

export function renderReceiptPdf(d: ReceiptData): Promise<Buffer> {
  return renderToBuffer(<ReceiptDoc d={d} />);
}
