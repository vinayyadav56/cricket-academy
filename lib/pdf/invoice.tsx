import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { paiseToRupees } from "@/lib/utils";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 11, color: "#0b1220", fontFamily: "Helvetica" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24, borderBottom: 2, borderColor: "#0f766e", paddingBottom: 12 },
  brand: { fontSize: 20, fontWeight: "bold", color: "#0f766e" },
  h2: { fontSize: 14, fontWeight: "bold", marginBottom: 6 },
  muted: { color: "#64748b" },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  table: { marginTop: 16, borderTop: 1, borderColor: "#e2e8f0" },
  th: { flexDirection: "row", backgroundColor: "#f1f5f9", padding: 6, fontWeight: "bold" },
  td: { flexDirection: "row", padding: 6, borderBottom: 1, borderColor: "#e2e8f0" },
  c1: { flex: 3 }, c2: { flex: 1, textAlign: "right" },
  totalBox: { marginTop: 16, alignSelf: "flex-end", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  grand: { fontSize: 14, fontWeight: "bold", color: "#0f766e", marginTop: 6, borderTop: 1, borderColor: "#e2e8f0", paddingTop: 6 },
});

export type InvoiceData = {
  academyName: string;
  invoiceNo: string;
  playerName: string;
  registrationNo: string;
  issueDate: string;
  dueDate: string;
  status: string;
  lines: { description: string; qty: number; unitMinor: number; totalMinor: number }[];
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
};

const inr = (m: number) => `Rs. ${paiseToRupees(m).toLocaleString("en-IN")}`;

function InvoiceDoc({ d }: { d: InvoiceData }) {
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.brand}>{d.academyName}</Text>
            <Text style={s.muted}>Fee Invoice</Text>
          </View>
          <View style={{ textAlign: "right" }}>
            <Text style={s.h2}>{d.invoiceNo}</Text>
            <Text style={s.muted}>Status: {d.status}</Text>
          </View>
        </View>

        <View style={{ marginBottom: 16 }}>
          <Text>Billed to: {d.playerName} ({d.registrationNo})</Text>
          <View style={s.row}><Text style={s.muted}>Issued: {d.issueDate}</Text><Text style={s.muted}>Due: {d.dueDate}</Text></View>
        </View>

        <View style={s.table}>
          <View style={s.th}><Text style={s.c1}>Description</Text><Text style={s.c2}>Qty</Text><Text style={s.c2}>Unit</Text><Text style={s.c2}>Amount</Text></View>
          {d.lines.map((l, i) => (
            <View key={i} style={s.td}>
              <Text style={s.c1}>{l.description}</Text>
              <Text style={s.c2}>{l.qty}</Text>
              <Text style={s.c2}>{inr(l.unitMinor)}</Text>
              <Text style={s.c2}>{inr(l.totalMinor)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totalBox}>
          <View style={s.totalRow}><Text style={s.muted}>Subtotal</Text><Text>{inr(d.subtotalMinor)}</Text></View>
          {d.discountMinor > 0 && <View style={s.totalRow}><Text style={s.muted}>Discount</Text><Text>-{inr(d.discountMinor)}</Text></View>}
          {d.taxMinor > 0 && <View style={s.totalRow}><Text style={s.muted}>Tax</Text><Text>{inr(d.taxMinor)}</Text></View>}
          <View style={[s.totalRow, s.grand]}><Text>Total</Text><Text>{inr(d.totalMinor)}</Text></View>
          <View style={s.totalRow}><Text style={s.muted}>Paid</Text><Text>{inr(d.paidMinor)}</Text></View>
          <View style={s.totalRow}><Text style={s.muted}>Balance</Text><Text>{inr(d.totalMinor - d.paidMinor)}</Text></View>
        </View>

        <Text style={[s.muted, { marginTop: 40, textAlign: "center" }]}>Thank you for being part of {d.academyName}.</Text>
      </Page>
    </Document>
  );
}

export function renderInvoicePdf(d: InvoiceData): Promise<Buffer> {
  return renderToBuffer(<InvoiceDoc d={d} />);
}
